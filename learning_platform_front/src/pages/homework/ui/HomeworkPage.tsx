import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ClipboardCheck, Plus, Search } from "lucide-react"
import { useCanEdit } from "@/entities/user"
import { homework as seed, type Homework } from "@/shared/demo/extras"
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
    const canEdit = useCanEdit()
    const [items, setItems] = useState<Homework[]>(seed)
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
                title="Задания"
                description={canEdit ? "Задания группам, работы на проверке и результаты." : "Что сдать, что на проверке и что уже принято."}
                actions={
                    <>
                        <PreviewNote />
                        {canEdit && <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />Новое задание</Button>}
                    </>
                }
            />

            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <Tabs<Tab>
                    label="Статус заданий"
                    value={tab}
                    onChange={setTab}
                    items={[
                        { id: "active", label: canEdit ? "Выданы" : "Нужно сделать", count: groups.active.length },
                        { id: "review", label: "На проверке", count: groups.review.length },
                        { id: "done", label: "Приняты", count: groups.done.length },
                    ]}
                    className="flex-1"
                />
                <div className="relative md:w-72">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по названию" aria-label="Поиск заданий" className="pl-9" />
                </div>
            </div>

            {list.length === 0 ? (
                <EmptyState icon={<ClipboardCheck />} title={query ? "Ничего не нашлось" : "Здесь пока пусто"} description={tab === "review" ? "Работы появятся, когда ученики начнут сдавать." : undefined} />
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
                                                <ProgressBar value={item.submitted / item.total} label="Сдали" />
                                                <span className="num shrink-0 text-xs text-muted-foreground">{item.submitted}/{item.total} сдали</span>
                                            </div>
                                        ) : item.status === "assigned" ? (
                                            <div className="flex items-center gap-3">
                                                <ProgressBar value={item.done / item.tasks} label="Выполнено" />
                                                <span className="num shrink-0 text-xs text-muted-foreground">{item.done}/{item.tasks} задач</span>
                                            </div>
                                        ) : null}
                                        <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
                                            <span className="text-muted-foreground">{item.group}</span>
                                            <span className={due.tone === "danger" ? "font-medium text-destructive" : due.tone === "warn" ? "font-medium text-[var(--status-warn-fg)]" : "text-muted-foreground"}>
                                                {item.score ? `оценка ${item.score}/10` : due.text}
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
                    onCreate={(item) => { setItems((prev) => [item, ...prev]); setTab("active") }}
                />
            )}
        </PageContainer>
    )
}
