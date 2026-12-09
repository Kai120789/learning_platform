import type { ReactNode } from "react"
import { cn } from "@/shared/lib/utils"

export type StatusTone = "info" | "ok" | "warn" | "danger" | "muted"

const toneClass: Record<StatusTone, string> = {
    info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
    ok: "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]",
    warn: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]",
    danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
    muted: "bg-[var(--status-muted-bg)] text-[var(--status-muted-fg)]",
}

export function StatusBadge({
    tone,
    children,
    className,
    strike,
}: {
    tone: StatusTone
    children: ReactNode
    className?: string
    strike?: boolean
}) {
    return (
        <span
            className={cn(
                "inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap",
                toneClass[tone],
                strike && "line-through",
                className,
            )}
        >
            {children}
        </span>
    )
}
