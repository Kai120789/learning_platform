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
        if (!title.trim()) next.title = "Введите название"
        if (!groupId) next.group = "Выберите группу"
        setErrors(next)
        if (Object.keys(next).length) return
        const group = groups.find((item) => String(item.id) === groupId)!
        onCreate({
            id: Date.now(), title: title.trim(), subjectId: group.subject.id, subject: group.subject.title, group: group.title,
            dueAt: new Date(`${due}T20:00:00`).toISOString(), status: "assigned", tasks: 10, done: 0, submitted: 0, total: group.users?.length ?? 0,
            description: text.trim() || "Без описания", attachments: [],
        })
        dispatch(notificationActions.addNotification({ message: `Задание выдано группе «${group.title}»`, type: "success" }))
        onOpenChange(false)
        setTitle(""); setText(""); setGroupId("")
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Новое задание</DialogTitle>
                    <DialogDescription>Ученики увидят его на главной и в разделе «Задания».</DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="hw-title" className="text-sm font-medium">Название</label>
                        <Input id="hw-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={Boolean(errors.title)} placeholder="Например: Задачи на проценты" />
                        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label htmlFor="hw-group" className="text-sm font-medium">Группа</label>
                            <NativeSelect id="hw-group" value={groupId} onChange={(e) => setGroupId(e.target.value)} aria-invalid={Boolean(errors.group)}>
                                <option value="" disabled>Выберите</option>
                                {groups.map((group) => <option key={group.id} value={group.id}>{group.title}</option>)}
                            </NativeSelect>
                            {errors.group && <p className="text-xs text-destructive">{errors.group}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="hw-due" className="text-sm font-medium">Сдать до</label>
                            <Input id="hw-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="hw-text" className="text-sm font-medium">Условие <span className="font-normal text-muted-foreground">(необязательно)</span></label>
                        <Textarea id="hw-text" value={text} onChange={(e) => setText(e.target.value)} className="min-h-28" placeholder="Что сделать и в каком виде сдать" />
                    </div>
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
                        <Button type="submit">Выдать задание</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
