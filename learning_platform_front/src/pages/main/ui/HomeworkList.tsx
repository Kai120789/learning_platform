import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import type { Homework } from "@/shared/demo/extras"
import { dueLabel, statusLabel } from "@/shared/demo/homeworkMeta"
import { ProgressBar, SubjectTag } from "@/shared/ui/ds"
import { StatusBadge } from "@/shared/ui/StatusBadge"

export function HomeworkList({ items, mode }: { items: Homework[]; mode: "student" | "tutor" }) {
    const { t } = useTranslation()
    return (
        <ul className="divide-y divide-border">
            {items.map((item) => {
                const due = dueLabel(item.dueAt)
                const status = statusLabel[item.status]
                return (
                    <li key={item.id}>
                        <Link to={`/homework/${item.id}`} className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2">
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <p className="truncate text-[15px] font-medium">{item.title}</p>
                                <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
                                    <SubjectTag id={item.subjectId} title={item.subject} size="sm" />
                                    <span>{item.group}</span>
                                </div>
                                {mode === "student" && item.status === "assigned" && (
                                    <div className="flex max-w-xs items-center gap-2">
                                        <ProgressBar value={item.done / item.tasks} label={t("interface.homework.problemsCompleted")} />
                                        <span className="num text-xs text-muted-foreground">{item.done}/{item.tasks}</span>
                                    </div>
                                )}
                                {mode === "tutor" && (
                                    <p className="text-xs text-muted-foreground">{t("interface.homework.submitted3")}<span className="num font-medium text-foreground">{item.submitted}</span>{t("interface.homework.of")}{item.total}</p>
                                )}
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <StatusBadge tone={status.tone}>{status.text}</StatusBadge>
                                <span className={due.tone === "danger" ? "text-xs font-medium text-destructive" : due.tone === "warn" ? "text-xs font-medium text-[var(--status-warn-fg)]" : "text-xs text-muted-foreground"}>
                                    {item.status === "accepted" && item.score ? t("interface.homework.grade10", { v1: item.score }) : due.text}
                                </span>
                            </div>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}
