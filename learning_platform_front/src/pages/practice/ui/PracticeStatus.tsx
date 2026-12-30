import { useTranslation } from "react-i18next"
import { CircleCheck, Clock3, ClipboardList, PencilLine, RotateCcw, TimerOff } from "lucide-react"
import type { Preview } from "@/entities/practice/api"
import { cn } from "@/shared/lib/utils"

const variants = {
    assigned: [
        ClipboardList,
        "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200",
    ],
    IN_PROGRESS: [
        PencilLine,
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-400/30 dark:bg-blue-400/10 dark:text-blue-300",
    ],
    SUBMITTED: [
        Clock3,
        "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300",
    ],
    CHECKED: [
        CircleCheck,
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300",
    ],
    RETURNED: [
        RotateCcw,
        "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-400/30 dark:bg-violet-400/10 dark:text-violet-300",
    ],
    expired: [
        TimerOff,
        "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-400/10 dark:text-rose-300",
    ],
} as const

export function PracticeStatus({ status }: { status: Preview["last_attempt_status"] | "expired" }) {
    const key = status ?? "assigned"
    const [Icon, color] = variants[key]
    const { t } = useTranslation()
    return (
        <span
            className={cn(
                "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium",
                color,
            )}
        >
            <Icon className="size-3.5" aria-hidden />
            {t(key === "expired" ? "attempt.expired" : "practice." + key)}
        </span>
    )
}
