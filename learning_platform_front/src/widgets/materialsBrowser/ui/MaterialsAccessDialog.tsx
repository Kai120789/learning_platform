import { useState } from "react"
import { StudentPicker } from "@/widgets/studentPicker/StudentPicker"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import type { ShortUserInfo } from "@/entities/group"
import { updateUsersFoldersAccess, updateUsersMaterialsAccess } from "@/entities/material"
import { notificationActions } from "@/features/notifications"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Separator } from "@/shared/ui/Separator"
import type { MaterialsTarget } from "../model/types"

type MaterialsAccessDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    target: MaterialsTarget | null
}

export function MaterialsAccessDialog({ open, onOpenChange, target }: MaterialsAccessDialogProps) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()

    const [selected, setSelected] = useState<ShortUserInfo[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    const closeModal = (nextOpen: boolean) => {
        if (isSubmitting) return
        onOpenChange(nextOpen)
        if (!nextOpen) {
            setSelected([])
            setIsSubmitting(false)
        }
    }

    const onSubmit = async () => {
        if (!target || selected.length === 0) return

        setIsSubmitting(true)

        const response =
            target.kind === "folder"
                ? await dispatch(
                      updateUsersFoldersAccess({
                          folder_ids: [target.folder.id],
                          user_ids: selected.map((user) => user.id),
                      }),
                  )
                : await dispatch(
                      updateUsersMaterialsAccess({
                          material_ids: [target.file.id],
                          user_ids: selected.map((user) => user.id),
                      }),
                  )

        setIsSubmitting(false)

        if (response.meta.requestStatus === "fulfilled") {
            dispatch(
                notificationActions.addNotification({
                    message: t("materials.accessSuccess"),
                    type: "success",
                }),
            )
            closeModal(false)
        } else {
            dispatch(
                notificationActions.addNotification({
                    message: t("materials.accessError"),
                    type: "error",
                }),
            )
        }
    }

    return (
        <Dialog open={open} onOpenChange={closeModal}>
            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("materials.accessTitle")}</DialogTitle>
                </DialogHeader>

                <StudentPicker
                    placeholder={t("materials.accessSearch")}
                    selected={selected}
                    onChange={setSelected}
                    disabled={isSubmitting}
                />
                <Separator className="my-1" />

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">
                        {t("materials.accessSelected", { count: selected.length })}
                    </span>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => closeModal(false)}>
                            {t("common.cancel")}
                        </Button>
                        <Button disabled={selected.length === 0 || isSubmitting} onClick={onSubmit}>
                            {t("materials.accessSubmit")}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
