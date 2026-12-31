import { cn } from "@/shared/lib/utils"

import { subjectSlot } from "./subjectColor"

export function SubjectTag({ id, title, className, size = "md" }: { id?: number | null; title: string; className?: string; size?: "sm" | "md" }) {
    const slot = subjectSlot(id)
    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
                size === "sm" ? "h-6 px-2 text-xs" : "h-7 px-2.5 text-[13px]",
                className,
            )}
            style={{ backgroundColor: `var(--subj-${slot}-bg)`, color: `var(--subj-${slot})` }}
        >
            <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
            <span className="truncate">{title}</span>
        </span>
    )
}
