import type { ReactNode } from "react"
import { cn } from "@/shared/lib/utils"

export function ProgressBar({ value, className, color, label }: { value: number; className?: string; color?: string; label?: string }) {
    const pct = Math.max(0, Math.min(1, value)) * 100
    return (
        <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            aria-label={label}
            className={cn("h-2 w-full overflow-hidden rounded-full bg-secondary", className)}
        >
            <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>
    )
}

export function ProgressRing({ value, size = 56, stroke = 6, color = "var(--primary)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    const pct = Math.max(0, Math.min(1, value))
    return (
        <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90" aria-hidden>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--secondary)" strokeWidth={stroke} />
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
            </svg>
            <span className="absolute text-xs font-semibold">{children}</span>
        </span>
    )
}
