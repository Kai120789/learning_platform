import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { addDays, format } from "date-fns"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getAllGroups } from "@/entities/group"
import { notificationActions } from "@/features/notifications"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import type { Homework } from "@/shared/demo/extras"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Textarea } from "@/shared/ui/Textarea"

export function CreateHomeworkDialog({ open, onOpenChange, onCreate }: { open: boolean; onOpenChange: (open: boolean) => void; onCreate: (item: Homework) => void }) {
    const { t } = useTranslation()
    const groups = useAppSelector(getAllGroups) ?? []
    const dispatch = useAppDispatch()
    const [title, setTitle] = useState("")
    const [groupId, setGroupId] = useState("")
    const [due, setDue] = useState(format(addDays(new Date(), 3), "yyyy-MM-dd"))
    const [text, setText] = useState("")
    const [errors, setErrors] = useState<{ title?: string; group?: string }>({})

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        const next: typeof errors = {}
        if (!title.trim()) next.title = t("interface.homework.enterATitle")
        if (!groupId) next.group = t("interface.homework.chooseAGroup")
        setErrors(next)
        if (Object.keys(next).length) return
        const group = groups.find((item) => String(item.id) === groupId)!
        onCreate({
            id: Date.now(), title: title.trim(), subjectId: group.subject.id, subject: subjectTitle(group.subject.title), group: group.title,
            dueAt: (due ? new Date(`${due}T20:00:00`) : addDays(new Date(), 3)).toISOString(), status: "assigned", tasks: 10, done: 0, submitted: 0, total: group.users?.length ?? 0,
            description: text.trim() || t("interface.homework.noDescription"), attachments: [],
        })
        dispatch(notificationActions.addNotification({ message: t("interface.homework.assignmentGivenTo", { v1: group.title }), type: "success" }))
        onOpenChange(false)
        setTitle(""); setText(""); setGroupId("")
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{t("interface.homework.newAssignment")}</DialogTitle>
                    <DialogDescription>{t("interface.homework.studentsCanFindItOnTheir")}</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="hw-title" className="text-sm font-medium">{t("interface.homework.title")}</label>
                        <Input id="hw-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={Boolean(errors.title)} placeholder={t("interface.homework.examplePercentageProblems")} />
                        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label htmlFor="hw-group" className="text-sm font-medium">{t("interface.homework.group")}</label>
                            <NativeSelect id="hw-group" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-invalid={Boolean(errors.group)}>
                                <option value="" disabled>{t("interface.homework.select")}</option>
                                {groups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
                            </NativeSelect>
                            {errors.group && <p className="text-xs text-destructive">{errors.group}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="hw-due" className="text-sm font-medium">{t("interface.homework.dueDate")}</label>
                            <Input id="hw-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="hw-text" className="text-sm font-medium">{t("interface.homework.instructions")}<span className="font-normal text-muted-foreground">{t("interface.homework.optional")}</span></label>
                        <Textarea id="hw-text" value={text} onChange={(e) => setText(e.target.value)} className="min-h-28" placeholder={t("interface.homework.describeTheTaskAndHowTo")} />
                    </div>
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("interface.homework.cancel")}</Button>
                        <Button type="submit">{t("interface.homework.assign")}</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
