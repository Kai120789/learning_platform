import { subjectLabel } from "@/entities/subject/lib/subjectLabel"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getRouteGroup } from "@/app/router/routePaths"
import { createGroup, type GroupResponse } from "@/entities/group"
import { getSubjects } from "@/entities/subject"
import { notificationActions } from "@/features/notifications"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Textarea } from "@/shared/ui/Textarea"

type CreateGroupModalProps = {
    isOpen: boolean
    setIsOpen: (isOpen: boolean) => void
}

export function CreateGroupModal({ isOpen, setIsOpen }: CreateGroupModalProps) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const subjects = useAppSelector(getSubjects) ?? []

    const [title, setTitle] = useState("")
    const [description, setDescription] = useState("")
    const [subjectId, setSubjectId] = useState("")
    const [errors, setErrors] = useState<{ title?: string; subject?: string; submit?: string }>({})
    const [submitting, setSubmitting] = useState(false)

    const reset = () => {
        setTitle("")
        setDescription("")
        setSubjectId("")
        setErrors({})
    }

    const onOpenChange = (open: boolean) => {
        setIsOpen(open)
        if (!open) reset()
    }

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const next: typeof errors = {}
        if (!title.trim()) next.title = t("v2.groups.titleRequired")
        if (!subjectId) next.subject = t("v2.groups.subjectRequired")
        setErrors(next)
        if (Object.keys(next).length) return

        setSubmitting(true)
        const response = await dispatch(createGroup({
            title: title.trim(),
            description: description.trim(),
            subject_id: Number(subjectId),
        }))
        setSubmitting(false)

        if (response.meta.requestStatus === "fulfilled") {
            const created = response.payload as GroupResponse
            dispatch(notificationActions.addNotification({ message: t("groups.createSuccess"), type: "success" }))
            onOpenChange(false)
            navigate(`${getRouteGroup(created.id)}?addStudents=1`)
        } else {
            setErrors({ submit: t("groups.createError") })
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="p-5 sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="pr-10 text-left text-lg">{t("groups.createTitle")}</DialogTitle>
                </DialogHeader>
                <form className="space-y-4" onSubmit={onSubmit} noValidate>
                    <div className="space-y-1.5">
                        <label htmlFor="group-title" className="text-sm font-medium">{t("groups.name")}</label>
                        <Input
                            id="group-title"
                            autoFocus
                            value={title}
                            aria-invalid={Boolean(errors.title)}
                            placeholder={t("v2.groups.titlePlaceholder")}
                            onChange={(event) => setTitle(event.target.value)}
                        />
                        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="group-subject" className="text-sm font-medium">{t("groups.subject")}</label>
                        <NativeSelect
                            id="group-subject"
                            value={subjectId}
                            aria-invalid={Boolean(errors.subject)}
                            onChange={(event) => setSubjectId(event.target.value)}
                        >
                            <option value="" disabled>{t("v2.groups.chooseSubject")}</option>
                            {subjects.map((subject) => (
                                <option key={subject.id} value={subject.id}>{subjectLabel(subject)}</option>
                            ))}
                        </NativeSelect>
                        {errors.subject && <p className="text-xs text-destructive">{errors.subject}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="group-description" className="text-sm font-medium">
                            {t("groups.description")} <span className="font-normal text-muted-foreground">({t("v2.common.optional")})</span>
                        </label>
                        <Textarea
                            id="group-description"
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            className="max-h-40 min-h-20"
                        />
                    </div>
                    {errors.submit && <p className="text-sm text-destructive" role="alert">{errors.submit}</p>}
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("v2.common.cancel")}</Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting && <Loader2 className="size-4 animate-spin" />}
                            {t("v2.groups.createAndAdd")}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
