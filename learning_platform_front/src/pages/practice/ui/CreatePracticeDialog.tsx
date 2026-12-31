import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { Textarea } from "@/shared/ui/Textarea"
import { SubjectSelect } from "./PracticeSubject"
import type { Title } from "@/entities/practice/api"

export function CreatePracticeDialog({
    heading,
    initial,
    close,
    save,
}: {
    heading: string
    initial?: Title
    close: () => void
    save: (data: Title) => Promise<void>
}) {
    const { t } = useTranslation()
    const [title, setTitle] = useState(initial?.title ?? "")
    const [subject, setSubject] = useState(String(initial?.subject_id ?? ""))
    const [description, setDescription] = useState(initial?.description ?? "")
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open && !busy) close()
            }}
        >
            <DialogContent
                aria-describedby={undefined}
                className="max-h-[92dvh] overflow-y-auto overscroll-contain sm:max-w-lg"
            >
                <DialogHeader>
                    <DialogTitle>{heading}</DialogTitle>
                </DialogHeader>
                <form
                    className="space-y-4"
                    onSubmit={async (e) => {
                        e.preventDefault()
                        if ((initial && !title.trim()) || busy) return
                        setBusy(true)
                        setFailed(false)
                        try {
                            await save({
                                title: title.trim() || t("exercise.untitled"),
                                description: description.trim(),
                                subject_id: subject ? Number(subject) : null,
                            })
                            close()
                        } catch {
                            setFailed(true)
                        } finally {
                            setBusy(false)
                        }
                    }}
                >
                    <label className="grid gap-2 font-medium">
                        {t("practice.title")}
                        <Input
                            name="title"
                            autoComplete="off"
                            placeholder={t("practice.titleExample")}
                            className="font-normal"
                            required={!!initial}
                            maxLength={255}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </label>
                    <label className="grid min-w-0 gap-2 font-medium">
                        <span className="flex items-center justify-between gap-2">
                            {t("paging.subject")}
                            <span className="text-xs font-normal text-muted-foreground">{t("practice.optional")}</span>
                        </span>
                        <SubjectSelect value={subject} onChange={setSubject} disabled={busy} />
                    </label>
                    <label className="grid gap-2 font-medium">
                        <span className="flex items-center justify-between gap-2">
                            {t("practice.description")}
                            <span className="text-xs font-normal text-muted-foreground">
                                {t("practice.optional")}
                            </span>
                        </span>
                        <Textarea
                            rows={4}
                            name="description"
                            className="font-normal"
                            placeholder={t("practice.descriptionExample")}
                            maxLength={1000}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </label>
                    {failed && (
                        <p role="alert" className="text-destructive">
                            {t("practice.failure")}
                        </p>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button type="button" disabled={busy} variant="outline" onClick={close}>
                            {t("practice.cancel")}
                        </Button>
                        <Button type="submit" disabled={busy || (!!initial && !title.trim())}>
                            {t(
                                initial
                                    ? "practice.save"
                                    : title.trim()
                                      ? "practice.create"
                                      : "exercise.draft",
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
