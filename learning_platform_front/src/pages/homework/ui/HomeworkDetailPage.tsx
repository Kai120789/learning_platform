import { getDateLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { format } from "date-fns"
import { Check, FileText, ImagePlus, RotateCcw, Upload } from "lucide-react"
import { useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getSampleHomework } from "@/shared/demo/extras"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PersonAvatar, PreviewNote, Section, SubjectTag } from "@/shared/ui/ds"
import { EmptyState } from "@/shared/ui/States"
import { StatusBadge } from "@/shared/ui/StatusBadge"
import { Textarea } from "@/shared/ui/Textarea"
import { dueLabel, statusLabel } from "@/shared/demo/homeworkMeta"

type Submission = { id: number; at: string | null; status: "review" | "accepted" | "returned" | "missing"; score?: number }

export default function HomeworkDetailPage() {
    const { t } = useTranslation()
    const { homeworkId } = useParams()
    const canEdit = useCanEdit()
    const dispatch = useAppDispatch()
    const item = getSampleHomework(t).find((entry) => entry.id === Number(homeworkId))
    const [files, setFiles] = useState<File[]>([])
    const [comment, setComment] = useState("")
    const [sent, setSent] = useState(item?.status === "review" || item?.status === "accepted")
    const names = [t("interface.homework.ivanPetrov"), t("interface.homework.mariaKozlova"), t("interface.homework.olegSidorov"), t("interface.homework.dariaLebedeva")]
    const [subs, setSubs] = useState<Submission[]>(() => names.map((_, i) => ({
        id: i + 1,
        at: i < (item?.submitted ?? 0) ? new Date(Date.now() - (i + 1) * 3_600_000 * 5).toISOString() : null,
        status: i < (item?.submitted ?? 0) ? (item?.status === "accepted" ? "accepted" : "review") : "missing",
        score: item?.status === "accepted" ? 8 + (i % 3) : undefined,
    })))

    if (!item) {
        return (
            <PageContainer>
                <EmptyState title={t("interface.homework.assignmentNotFound")} action={<Link to="/homework" className={buttonVariants({ variant: "outline" })}>{t("interface.homework.backToAssignments")}</Link>} />
            </PageContainer>
        )
    }

    const due = dueLabel(item.dueAt)
    const status = statusLabel[item.status]
    const mark = (id: number, next: Submission["status"]) => {
        setSubs((prev) => prev.map((sub) => (sub.id === id ? { ...sub, status: next, score: next === "accepted" ? 9 : undefined } : sub)))
        dispatch(notificationActions.addNotification({ message: next === "accepted" ? t("interface.homework.submissionAccepted") : t("interface.homework.submissionReturnedForRevision"), type: "success" }))
    }

    return (
        <PageContainer>
            <PageHeader
                breadcrumbs={[{ label: t("interface.homework.assignments"), to: "/homework" }, { label: item.title }]}
                title={item.title}
                description={<span className="flex flex-wrap items-center gap-2"><SubjectTag id={item.subjectId} title={item.subject} size="sm" />{item.group}{t("interface.homework.due")}{format(new Date(item.dueAt), "d MMMM, HH:mm", { locale: getDateLocale() })}</span>}
                actions={<><PreviewNote /><StatusBadge tone={status.tone} className="h-8 px-3 text-sm">{status.text}</StatusBadge></>}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] [&>*]:min-w-0">
                <div className="space-y-6">
                    <Section title={t("interface.homework.instructions2")}>
                        <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{item.description}</p>
                        {item.attachments.length > 0 && (
                            <ul className="mt-4 flex flex-wrap gap-2">
                                {item.attachments.map((file) => (
                                    <li key={file.name} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm">
                                        <FileText className="size-4 text-primary" aria-hidden />{file.name}<span className="text-xs text-muted-foreground">{file.size}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Section>

                    {canEdit ? (
                        <Section title={t("interface.homework.studentSubmissions")} eyebrow={t("interface.homework.ofSubmitted", { v1: subs.filter((s) => s.at).length, v2: subs.length })} flush>
                            <ul className="divide-y divide-border border-t border-border">
                                {subs.map((sub) => (
                                    <li key={sub.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                                        <PersonAvatar name={names[sub.id - 1]} id={sub.id} size="sm" />
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium">{names[sub.id - 1]}</p>
                                            <p className="text-xs text-muted-foreground">{sub.at ? t("interface.homework.submitted3Photos", { v1: format(new Date(sub.at), "d MMM, HH:mm", { locale: getDateLocale() }) }) : t("interface.homework.notSubmittedYet")}</p>
                                        </div>
                                        {sub.status === "review" && (
                                            <div className="flex gap-2">
                                                <Button size="sm" variant="outline" onClick={() => mark(sub.id, "returned")}><RotateCcw />{t("interface.homework.returnForRevision")}</Button>
                                                <Button size="sm" onClick={() => mark(sub.id, "accepted")}><Check />{t("interface.homework.accept")}</Button>
                                            </div>
                                        )}
                                        {sub.status === "accepted" && <StatusBadge tone="ok">{t("interface.homework.accepted")}{sub.score}/10</StatusBadge>}
                                        {sub.status === "returned" && <StatusBadge tone="danger">{t("interface.homework.needsRevision")}</StatusBadge>}
                                        {sub.status === "missing" && <StatusBadge tone="muted">{t("interface.homework.notSubmitted")}</StatusBadge>}
                                    </li>
                                ))}
                            </ul>
                        </Section>
                    ) : (
                        <Section title={sent ? t("interface.homework.yourSubmission") : t("interface.homework.submitWork")}>
                            {sent ? (
                                <div className="flex items-start gap-3 rounded-xl bg-[var(--status-ok-bg)] p-4 text-[var(--status-ok-fg)]">
                                    <Check className="mt-0.5 size-5" aria-hidden />
                                    <div>
                                        <p className="font-semibold">{item.status === "accepted" ? t("interface.homework.acceptedGrade10", { v1: item.score }) : t("interface.homework.workSubmitted")}</p>
                                        <p className="text-sm opacity-85">{item.status === "accepted" ? t("interface.homework.niceWork") : t("interface.homework.yourTutorWillReviewItAnd")}</p>
                                    </div>
                                </div>
                            ) : (
                                <form
                                    className="space-y-4"
                                    onSubmit={(event) => {
                                        event.preventDefault()
                                        if (files.length === 0) return
                                        setSent(true)
                                        dispatch(notificationActions.addNotification({ message: t("interface.homework.submittedForReview"), type: "success" }))
                                    }}
                                >
                                    <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-surface-2 px-6 py-10 text-center transition-colors hover:border-primary/50">
                                        <ImagePlus className="size-7 text-primary" aria-hidden />
                                        <span className="font-medium">{t("interface.homework.addPhotosOrAPdfOf")}</span>
                                        <span className="text-sm text-muted-foreground">{t("interface.homework.multipleFilesAllowedUpTo20")}</span>
                                        <input type="file" multiple accept="image/*,.pdf" className="sr-only" onChange={(event) => setFiles(Array.from(event.target.files ?? []))} />
                                    </label>
                                    {files.length > 0 && (
                                        <ul className="space-y-1.5 text-sm">{files.map((file) => <li key={file.name} className="flex items-center gap-2"><FileText className="size-4 text-muted-foreground" aria-hidden />{file.name}</li>)}</ul>
                                    )}
                                    <div className="space-y-1.5">
                                        <label htmlFor="hw-comment" className="text-sm font-medium">{t("interface.homework.noteToYourTutor")}<span className="font-normal text-muted-foreground">{t("interface.homework.optional")}</span></label>
                                        <Textarea id="hw-comment" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("interface.homework.exampleIGotStuckOnProblem")} />
                                    </div>
                                    <Button type="submit" size="lg" disabled={files.length === 0}><Upload />{t("interface.homework.submitWork")}</Button>
                                    {files.length === 0 && <p className="text-xs text-muted-foreground">{t("interface.homework.youCanSubmitOnceYouAdd")}</p>}
                                </form>
                            )}
                        </Section>
                    )}
                </div>

                <aside className="space-y-4">
                    <div className="rounded-xl border border-border bg-card p-5">
                        <p className="eyebrow">{t("interface.homework.deadline")}</p>
                        <p className="mt-1 font-display text-2xl font-semibold first-letter:uppercase">{format(new Date(item.dueAt), "EEEE, d MMMM", { locale: getDateLocale() })}</p>
                        <p className={due.tone === "danger" ? "text-sm font-medium text-destructive" : due.tone === "warn" ? "text-sm font-medium text-[var(--status-warn-fg)]" : "text-sm text-muted-foreground"}>{due.text}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{t("interface.homework.problems")}</p><p className="font-display text-2xl font-semibold tabular-nums">{item.tasks}</p></div>
                        <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{t("interface.homework.submitted")}</p><p className="font-display text-2xl font-semibold tabular-nums">{item.submitted}/{item.total}</p></div>
                    </div>
                </aside>
            </div>
        </PageContainer>
    )
}
