import type { ReactNode } from "react"
import { ArrowDownRight, ArrowUpRight } from "lucide-react"
import { cn } from "@/shared/lib/utils"

type StatProps = {
    label: string
    value: ReactNode
    hint?: ReactNode
    delta?: number
    icon?: ReactNode
    className?: string
    tone?: "default" | "brand" | "marker"
}

export function Stat({ label, value, hint, delta, icon, className, tone = "default" }: StatProps) {
    return (
        <div
            className={cn(
                "relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl border p-5",
                tone === "brand" && "border-transparent bg-brand text-brand-foreground",
                tone === "marker" && "border-transparent bg-marker text-marker-foreground",
                tone === "default" && "border-border bg-card",
                className,
            )}
        >
            <div className="flex items-start justify-between gap-3">
                <span className={cn("text-sm", tone === "default" ? "text-muted-foreground" : "opacity-80")}>{label}</span>
                {icon && <span className={cn("[&_svg]:size-4", tone === "default" ? "text-muted-foreground" : "opacity-80")} aria-hidden>{icon}</span>}
            </div>
            <div className="flex items-end justify-between gap-2">
                <span className="font-display text-[28px] leading-none font-semibold tabular-nums">{value}</span>
                {typeof delta === "number" && (
                    <span
                        className={cn(
                            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                            tone === "brand" ? "bg-white/15" : tone === "marker" ? "bg-card/70" : delta >= 0 ? "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]" : "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
                        )}
                    >
                        {delta >= 0 ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
                        {Math.abs(Math.round(delta * 100))}%
                    </span>
                )}
            </div>
            {hint && <span className={cn("-mt-1 text-xs", tone === "default" ? "text-muted-foreground" : "opacity-75")}>{hint}</span>}
        </div>
    )
}
