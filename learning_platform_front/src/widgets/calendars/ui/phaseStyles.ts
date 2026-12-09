import type { LessonPhase } from "@/entities/lesson"

export const phaseBlock: Record<LessonPhase, string> = {
    scheduled: "bg-[var(--status-muted-bg)] text-[var(--status-muted-fg)] border-[var(--status-muted-fg)]/20",
    soon: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)] border-[var(--status-info-fg)]/30",
    overdue: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)] border-[var(--status-warn-fg)]/30",
    live: "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)] border-[var(--status-ok-fg)]/30",
    completed: "bg-muted/60 text-muted-foreground border-border",
    cancelled: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)] border-[var(--status-danger-fg)]/20 line-through opacity-70",
}

export const phaseDot: Record<LessonPhase, string> = {
    scheduled: "bg-[var(--status-muted-fg)]",
    soon: "bg-[var(--status-info-fg)]",
    overdue: "bg-[var(--status-warn-fg)]",
    live: "bg-[var(--status-ok-fg)]",
    completed: "bg-muted-foreground/50",
    cancelled: "bg-[var(--status-danger-fg)]",
}
