import { useTranslation } from "react-i18next"
import { StatusBadge, type StatusTone } from "@/shared/ui/StatusBadge"
import { getLessonPhase, type LessonPhase } from "../lib/lessonTiming"
import type { LessonData } from "../types/types"

const tone: Record<LessonPhase, StatusTone> = {
    scheduled: "muted",
    soon: "info",
    overdue: "warn",
    live: "ok",
    completed: "muted",
    cancelled: "danger",
}

export function LessonStatusBadge({ lesson, className }: { lesson: LessonData; className?: string }) {
    const { t } = useTranslation()
    const phase = getLessonPhase(lesson)
    return (
        <StatusBadge tone={tone[phase]} className={className} strike={phase === "cancelled"}>
            {phase === "live" && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />}
            {phase === "completed" && <span aria-hidden>✓</span>}
            {t(`v2.phase.${phase}`)}
        </StatusBadge>
    )
}
