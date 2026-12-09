import { useTranslation } from "react-i18next"
import {
    eachDayOfInterval,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    isToday,
    startOfMonth,
    startOfWeek,
} from "date-fns"
import { getLessonStart } from "@/entities/lesson"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { cn } from "@/shared/lib/utils"
import { phaseDot } from "./phaseStyles"
import type { CalendarLesson } from "./types"

type MonthGridProps = {
    month: Date
    items: CalendarLesson[]
    onDayClick: (day: Date) => void
    onSelect: (lessonId: number) => void
}

export function MonthGrid({ month, items, onDayClick, onSelect }: MonthGridProps) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const days = eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
    })
    const weekdays = days.slice(0, 7).map((day) => format(day, "EEEEEE", { locale }))

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="grid grid-cols-7 border-b border-border">
                {weekdays.map((label) => (
                    <div key={label} className="py-2 text-center text-xs text-muted-foreground uppercase">{label}</div>
                ))}
            </div>
            <div className="grid grid-cols-7">
                {days.map((day) => {
                    const dayItems = items
                        .filter((item) => isSameDay(getLessonStart(item.lesson), day))
                        .sort((a, b) => a.lesson.startTime.localeCompare(b.lesson.startTime))
                    const outside = !isSameMonth(day, month)
                    return (
                        <div
                            key={day.toISOString()}
                            className={cn(
                                "min-h-24 border-r border-b border-border p-1 [&:nth-child(7n)]:border-r-0",
                                outside && "bg-muted/40",
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => onDayClick(day)}
                                className={cn(
                                    "mb-1 flex size-7 cursor-pointer items-center justify-center rounded-full text-xs font-medium hover:bg-muted",
                                    outside && "text-muted-foreground",
                                    isToday(day) && "bg-primary text-primary-foreground hover:bg-primary/90",
                                )}
                                aria-label={t("v2.schedule.openDay", { date: format(day, "d MMMM", { locale }) })}
                            >
                                {format(day, "d")}
                            </button>
                            <div className="space-y-0.5">
                                {dayItems.slice(0, 2).map(({ lesson, title, phase }) => (
                                    <button
                                        key={lesson.id}
                                        type="button"
                                        onClick={() => onSelect(lesson.id)}
                                        className={cn(
                                            "flex w-full cursor-pointer items-center gap-1 rounded px-1 py-0.5 text-left text-[11px] leading-tight hover:bg-muted",
                                            phase === "cancelled" && "line-through opacity-60",
                                        )}
                                    >
                                        <span className={cn("size-1.5 shrink-0 rounded-full", phaseDot[phase])} aria-hidden />
                                        <span className="shrink-0 tabular-nums text-muted-foreground">{format(getLessonStart(lesson), "HH:mm")}</span>
                                        <span className="truncate">{title}</span>
                                    </button>
                                ))}
                                {dayItems.length > 2 && (
                                    <button
                                        type="button"
                                        onClick={() => onDayClick(day)}
                                        className="cursor-pointer px-1 text-[11px] font-medium text-primary hover:underline"
                                    >
                                        {t("v2.schedule.more", { count: dayItems.length - 2 })}
                                    </button>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
