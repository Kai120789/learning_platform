import { useState } from "react"
import { StudentPicker } from "@/widgets/studentPicker/StudentPicker"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { addTutorStudents, type TutorUserData } from "@/entities/tutor"
import type { ShortUserInfo } from "@/entities/group"
import { notificationActions } from "@/features/notifications"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Separator } from "@/shared/ui/Separator"

type TutorAddStudentsDialogProps = {
    isOpen: boolean
    setIsOpen: (open: boolean) => void
    onAdded: () => void
}

export function TutorAddStudentsDialog({ isOpen, setIsOpen, onAdded }: TutorAddStudentsDialogProps) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const [selected, setSelected] = useState<ShortUserInfo[]>([])
    const [busy, setBusy] = useState(false)
    function closeModal(open: boolean) {
        if (busy) return
        setIsOpen(open)
        if (!open) setSelected([])
    }

    const onAdd = async () => {
        setBusy(true)
        const users = selected.map(
            (user): TutorUserData => ({
                id: user.id,
                name: user.name,
                surname: user.surname,
                patronymic: user.patronymic,
                tgUsername: user.tg_username,
            }),
        )
        const response = await dispatch(addTutorStudents(users))
        setBusy(false)
        onAdded()
        if (response.meta.requestStatus === "fulfilled") {
            dispatch(
                notificationActions.addNotification({
                    message: t("tutors.studentsAddSuccess"),
                    type: "success",
                }),
            )
            closeModal(false)
        } else {
            dispatch(
                notificationActions.addNotification({
                    message: t("tutors.studentsAddError"),
                    type: "error",
                }),
            )
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={closeModal}>
            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("tutors.addStudents")}</DialogTitle>
                </DialogHeader>
                <StudentPicker
                    placeholder={t("paging.find")}
                    selected={selected}
                    onChange={setSelected}
                    disabled={busy}
                    excludeTutorStudents
                />
                <Separator className="my-1" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground">
                        {t("tutors.selectedCount", { count: selected.length })}
                    </span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => closeModal(false)}>
                            {t("common.cancel")}
                        </Button>
                        <Button size="sm" disabled={!selected.length || busy} onClick={onAdd}>
                            {t("common.add")}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
