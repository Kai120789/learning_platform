import { useState } from "react"
import { StudentPicker } from "@/widgets/studentPicker/StudentPicker"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { addUsersToGroup } from "@/entities/group"
import type { GroupUser, ShortUserInfo } from "@/entities/group"
import { notificationActions } from "@/features/notifications"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Separator } from "@/shared/ui/Separator"

type AddUsersToGroupModalProps = {
    isOpen: boolean
    setIsOpen: (isOpen: boolean) => void
    groupID: number
    existingUsers?: GroupUser[]
}

export function AddUsersToGroupModal({
    isOpen,
    setIsOpen,
    groupID,
    existingUsers,
}: AddUsersToGroupModalProps) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()

    const [selected, setSelected] = useState<ShortUserInfo[]>([])
    const [submitting, setSubmitting] = useState(false)
    const [addedCount, setAddedCount] = useState(0)

    const closeModal = (open: boolean) => {
        if (submitting) return
        setIsOpen(open)
        if (!open) {
            setSelected([])
            setAddedCount(0)
        }
    }

    const onClickAdd = async () => {
        const selectedUsers = selected.filter((user) => !existingUsers?.some((item) => item.id === user.id))
        setSubmitting(true)
        const response = await dispatch(
            addUsersToGroup({
                groupID: groupID,
                users: selectedUsers,
            }),
        )
        setSubmitting(false)
        if (response.meta.requestStatus == "fulfilled") {
            // Keep the panel open so the tutor can add more people in a row.
            setAddedCount((count) => count + selectedUsers.length)
            setSelected([])
        } else {
            dispatch(
                notificationActions.addNotification({
                    message: t("groups.addUsersError"),
                    type: "error",
                }),
            )
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={closeModal}>
            <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("groups.addUsersTitle")}</DialogTitle>
                </DialogHeader>

                <StudentPicker
                    placeholder={t("groups.searchUsers")}
                    selected={selected}
                    onChange={setSelected}
                    disabled={submitting}
                    exclude={existingUsers?.map((user) => user.id)}
                />
                <Separator className="my-1" />

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-muted-foreground" aria-live="polite">
                        {addedCount > 0 && selected.length === 0
                            ? t("v2.groups.addedCount", { count: addedCount })
                            : t("groups.selectedCount", { count: selected.length })}
                    </span>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => closeModal(false)}>
                            {addedCount > 0 ? t("v2.common.done") : t("v2.common.cancel")}
                        </Button>
                        <Button disabled={selected.length === 0 || submitting} onClick={onClickAdd}>
                            {selected.length > 0
                                ? t("v2.groups.addN", { count: selected.length })
                                : t("common.add")}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
