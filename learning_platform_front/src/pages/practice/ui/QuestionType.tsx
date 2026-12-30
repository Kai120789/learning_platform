import { useState } from "react"
import { useTranslation } from "react-i18next"
import {
    AlignLeft,
    ArrowDown01,
    BookOpen,
    Check,
    ChevronDown,
    CircleDot,
    Hash,
    ListChecks,
    ListFilter,
    Mic,
    SquareDashed,
    Star,
    TextCursorInput,
    Waypoints,
} from "lucide-react"
import type { Kind } from "@/entities/practice/api"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"

const icons = {
    THEORY: BookOpen,
    SELECT_ONE: CircleDot,
    SELECT_MANY: ListChecks,
    TEXT_INPUT: TextCursorInput,
    NUMBER_INPUT: Hash,
    OPEN_ANSWER: AlignLeft,
    MATCHING: Waypoints,
    FILL_GAPS_SELECT: ListFilter,
    FILL_GAPS_INPUT: SquareDashed,
    ORDERING: ArrowDown01,
    AUDIO_ANSWER: Mic,
    RATING: Star,
}

const groups = [
    ["shortGroup", ["SELECT_ONE", "SELECT_MANY", "TEXT_INPUT", "NUMBER_INPUT"]],
    ["exerciseGroup", ["FILL_GAPS_SELECT", "FILL_GAPS_INPUT", "MATCHING", "ORDERING"]],
    ["otherGroup", ["THEORY", "OPEN_ANSWER", "AUDIO_ANSWER", "RATING"]],
] as const

export function QuestionIcon({ kind, className }: { kind: Kind; className?: string }) {
    const Icon = icons[kind] ?? BookOpen
    return <Icon className={cn("size-4 shrink-0", className)} aria-hidden />
}

export function QuestionType({ kind, onChange }: { kind: Kind; onChange: (kind: Kind) => void }) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    aria-label={t("practice.type") + ", " + t("practice." + kind)}
                    className="h-10 min-w-0 max-w-full justify-start gap-2.5 rounded-[10px] px-3 text-left"
                >
                    <QuestionIcon kind={kind} className="size-[18px] text-accent-foreground" />
                    <span className="truncate">{t("practice." + kind)}</span>
                    <ChevronDown className="ml-auto text-muted-foreground" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="start"
                aria-label={t("practice.type")}
                collisionPadding={14}
                className="max-h-[min(74dvh,var(--radix-popover-content-available-height))] w-[var(--radix-popover-trigger-width)] min-w-0 gap-3 overflow-y-auto overscroll-contain p-3"
            >
                {groups.map(([group, items]) => (
                    <div key={group} role="group" aria-label={t("practice." + group)}>
                        <p className="mb-1.5 px-2 text-xs font-medium text-muted-foreground">
                            {t("practice." + group)}
                        </p>
                        <div className="grid gap-1 sm:grid-cols-2">
                            {items.map((value) => (
                                <button
                                    type="button"
                                    key={value}
                                    aria-pressed={kind === value}
                                    className={cn(
                                        "flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] leading-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                                        kind === value && "bg-accent text-accent-foreground hover:bg-accent",
                                    )}
                                    onClick={() => {
                                        if (value !== kind) onChange(value)
                                        setOpen(false)
                                    }}
                                >
                                    <QuestionIcon
                                        kind={value}
                                        className={kind === value ? "" : "text-muted-foreground"}
                                    />
                                    {t("practice." + value)}
                                    {kind === value && <Check className="ml-auto size-4 shrink-0" aria-hidden />}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </PopoverContent>
        </Popover>
    )
}
