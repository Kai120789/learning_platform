import { useTranslation } from "react-i18next"
import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ClipboardCheck, Plus, Search } from "lucide-react"
import { useCanEdit } from "@/entities/user"
import { getSampleHomework, type Homework } from "@/shared/demo/extras"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PreviewNote, ProgressBar, SubjectTag, Tabs } from "@/shared/ui/ds"
import { EmptyState } from "@/shared/ui/States"
import { StatusBadge } from "@/shared/ui/StatusBadge"
import { dueLabel, statusLabel } from "@/shared/demo/homeworkMeta"
import { CreateHomeworkDialog } from "./CreateHomeworkDialog"

type Tab = "active" | "review" | "done"

export default function HomeworkPage() {
    const { t } = useTranslation()
    const canEdit = useCanEdit()
    const [created, setCreated] = useState<Homework[]>([])
    const items = useMemo(() => [...created, ...getSampleHomework(t)], [created, t])
    const [tab, setTab] = useState<Tab>("active")
    const [query, setQuery] = useState("")
    const [createOpen, setCreateOpen] = useState(false)

    const groups = useMemo(() => ({
        active: items.filter((item) => item.status === "assigned" || item.status === "returned"),
        review: items.filter((item) => item.status === "review" || item.status === "submitted"),
        done: items.filter((item) => item.status === "accepted"),
    }), [items])
    const list = groups[tab].filter((item) => item.title.toLowerCase().includes(query.toLowerCase()))

    return (
        <PageContainer>
            <PageHeader
                title={t("interface.homework.assignments")}
                description={canEdit ? t("interface.homework.groupAssignmentsSubmissionsToReviewAnd") : t("interface.homework.workToSubmitWorkUnderReview")}
                actions={
                    <>
                        <PreviewNote />
                        {canEdit && <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{t("interface.homework.newAssignment")}</Button>}
                    </>
                }
            />

            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <Tabs<Tab>
                    label={t("interface.homework.assignmentStatus")}
                    value={tab}
                    onChange={setTab}
                    items={[
                        { id: "active", label: canEdit ? t("interface.homework.assigned") : t("interface.homework.toDo"), count: groups.active.length },
                        { id: "review", label: t("interface.homework.forReview"), count: groups.review.length },
                        { id: "done", label: t("interface.homework.accepted2"), count: groups.done.length },
                    ]}
                    className="flex-1"
                />
                <div className="relative md:w-72">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("interface.homework.searchByName")} aria-label={t("interface.homework.searchAssignments")} className="pl-9" />
                </div>
            </div>

            {list.length === 0 ? (
                <EmptyState icon={<ClipboardCheck />} title={query ? t("interface.homework.noMatchesFound") : t("interface.homework.nothingHereYet")} description={tab === "review" ? t("interface.homework.submissionsWillAppearWhenStudentsTurn") : undefined} />
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {list.map((item) => {
                        const due = dueLabel(item.dueAt)
                        const status = statusLabel[item.status]
                        return (
                            <li key={item.id}>
                                <Link to={`/homework/${item.id}`} className="group flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] hover:border-input hover:shadow-soft">
                                    <div className="flex items-start justify-between gap-3">
                                        <SubjectTag id={item.subjectId} title={item.subject} size="sm" />
                                        <StatusBadge tone={status.tone}>{status.text}</StatusBadge>
                                    </div>
                                    <div>
                                        <h2 className="font-display text-xl leading-snug font-semibold">{item.title}</h2>
                                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                                    </div>
                                    <div className="mt-auto space-y-3">
                                        {canEdit ? (
                                            <div className="flex items-center gap-3">
                                                <ProgressBar value={item.submitted / item.total} label={t("interface.homework.submitted")} />
                                                <span className="num shrink-0 text-xs text-muted-foreground">{item.submitted}/{item.total}{t("interface.homework.submitted2")}</span>
                                            </div>
                                        ) : item.status === "assigned" ? (
                                            <div className="flex items-center gap-3">
                                                <ProgressBar value={item.done / item.tasks} label={t("interface.homework.completed")} />
                                                <span className="num shrink-0 text-xs text-muted-foreground">{item.done}/{item.tasks}{t("interface.homework.problems2")}</span>
                                            </div>
                                        ) : null}
                                        <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
                                            <span className="text-muted-foreground">{item.group}</span>
                                            <span className={due.tone === "danger" ? "font-medium text-destructive" : due.tone === "warn" ? "font-medium text-[var(--status-warn-fg)]" : "text-muted-foreground"}>
                                                {item.score ? t("interface.homework.grade10", { v1: item.score }) : due.text}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}

            {canEdit && (
                <CreateHomeworkDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    onCreate={(item) => { setCreated((prev) => [item, ...prev]); setTab("active") }}
                />
            )}
        </PageContainer>
    )
}
