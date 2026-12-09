import type { ReactNode } from "react"
import { cn } from "@/shared/lib/utils"

type SectionProps = {
    title?: ReactNode
    eyebrow?: ReactNode
    action?: ReactNode
    children: ReactNode
    className?: string
    bodyClassName?: string
    flush?: boolean
}

export function Section({ title, eyebrow, action, children, className, bodyClassName, flush }: SectionProps) {
    return (
        <section className={cn("rounded-xl border border-border bg-card", className)}>
            {(title || action) && (
                <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
                    <div className="min-w-0">
                        {title && <h2 className="text-[15px] leading-tight font-semibold">{title}</h2>}
                        {eyebrow && <p className="mt-0.5 text-xs text-muted-foreground">{eyebrow}</p>}
                    </div>
                    {action && <div className="shrink-0">{action}</div>}
                </header>
            )}
            <div className={cn(flush ? "" : "px-5 pb-5", !title && !action && !flush && "pt-5", bodyClassName)}>{children}</div>
        </section>
    )
}
