import { cn } from "@/shared/lib/utils"

/** Mark: a bold "L" with a check mark — "the exam is passed". */
export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden>
            <rect width="32" height="32" rx="9" className="fill-primary" />
            <path d="M10.5 8.5V23H21" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M16.2 13.6l2.6 2.6 4.9-6" fill="none" stroke="white" strokeOpacity="0.7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
}

export function Logo({ compact, className }: { compact?: boolean; className?: string; inverted?: boolean }) {
    return (
        <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
            <LogoMark />
            {!compact && <span className="text-[17px] leading-none font-semibold tracking-tight">Learning</span>}
        </span>
    )
}
