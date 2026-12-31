import { useEffect, useRef, useState, type PointerEvent } from "react"
import { useTranslation } from "react-i18next"
import { format, isSameDay, isToday } from "date-fns"
import { Plus } from "lucide-react"
import { formatLessonTimeRange, getLessonEnd, getLessonStart } from "@/entities/lesson"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { cn } from "@/shared/lib/utils"
import { phaseBlock } from "./phaseStyles"
import type { CalendarLesson } from "./types"

const HOUR_START = 0
const HOUR_END = 24
const ROW = 48
const HORIZONTAL_SWIPE_MARGIN = 10
const VERTICAL_SWIPE_THRESHOLD = 20
const hours = Array.from({ length: HOUR_END - HOUR_START }, (_, index) => HOUR_START + index)

type WeekSwipe = {
    pointerId: number
    x: number
    y: number
    left: number
    top: number
    axis?: "x" | "y"
}

type TimeGridProps = {
    days: Date[]
    items: CalendarLesson[]
    selectedId?: number | null
    onSelect: (lessonId: number) => void
    onCreateAt?: (day: Date, hour: number) => void
    onDayClick?: (day: Date) => void
}

function minutesOf(date: Date) {
    return date.getHours() * 60 + date.getMinutes()
}

export function TimeGrid({ days, items, selectedId, onSelect, onCreateAt, onDayClick }: TimeGridProps) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const scrollRef = useRef<HTMLDivElement>(null)
    const swipeRef = useRef<WeekSwipe | null>(null)
    const [now, setNow] = useState(() => new Date())
    const isWeek = days.length > 1

    function startSwipe(event: PointerEvent<HTMLDivElement>) {
        const grid = event.currentTarget
        swipeRef.current = null
        if (!isWeek || event.pointerType !== "touch" || !event.isPrimary || grid.scrollWidth <= grid.clientWidth) return
        swipeRef.current = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            left: grid.scrollLeft,
            top: grid.scrollTop,
        }
    }

    function moveSwipe(event: PointerEvent<HTMLDivElement>) {
        const swipe = swipeRef.current
        if (!swipe || swipe.pointerId !== event.pointerId) return
        const grid = event.currentTarget
        const dx = swipe.x - event.clientX
        const dy = swipe.y - event.clientY
        if (!swipe.axis) {
            if (Math.abs(dx) > Math.abs(dy) + HORIZONTAL_SWIPE_MARGIN) {
                swipe.axis = "x"
            } else if (Math.abs(dy) >= VERTICAL_SWIPE_THRESHOLD) {
                // Native pan-y sends pointercancel. A diagonal start can leave the gesture with us.
                swipe.axis = "y"
                swipe.y = event.clientY
            } else return
            grid.setPointerCapture(event.pointerId)
            if (swipe.axis === "y") return
        }
        if (swipe.axis === "x") grid.scrollLeft = swipe.left + dx
        else grid.scrollTop = swipe.top + dy
    }

    function endSwipe() {
        swipeRef.current = null
    }

    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), 60_000)
        return () => window.clearInterval(id)
    }, [])

    const dayKey = days.map((day) => format(day, "yyyy-MM-dd")).join(",")

    // Scroll to "now" (or the first lesson) whenever the visible period changes.
    useEffect(() => {
        const node = scrollRef.current
        if (!node) return
        const visible = items.filter((item) => days.some((day) => isSameDay(day, getLessonStart(item.lesson))))
        const showsToday = days.some((day) => isToday(day))
        const anchorMinutes = showsToday
            ? minutesOf(new Date()) - 60
            : visible.length
                ? Math.min(...visible.map((item) => minutesOf(getLessonStart(item.lesson)))) - 30
                : 9 * 60
        node.scrollTop = Math.max(0, ((anchorMinutes - HOUR_START * 60) / 60) * ROW)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dayKey])

    const gridHeight = hours.length * ROW
    const columns = `3.25rem repeat(${days.length}, minmax(0, 1fr))`

    return (
        <div
            ref={scrollRef}
            className={cn("max-h-[min(66svh,684px)] overflow-auto", isWeek && "touch-pan-y touch-pinch-zoom")}
            onPointerDown={startSwipe}
            onPointerMove={moveSwipe}
            onPointerUp={endSwipe}
            onPointerCancel={endSwipe}
        >
            <div className={isWeek ? "min-w-[52rem]" : undefined}>
                {onDayClick && (
                    <div className="sticky top-0 z-30 grid border-b bg-surface-2" style={{ gridTemplateColumns: columns }}>
                        <div className="sticky left-0 z-10 bg-surface-2" />
                        {days.map((day) => (
                            <button
                                key={day.toISOString()}
                                type="button"
                                onClick={() => onDayClick(day)}
                                className="flex cursor-pointer items-center justify-center gap-1 border-l py-2 transition-colors hover:bg-accent"
                                aria-label={format(day, "EEEE, d MMMM", { locale })}
                            >
                                <span className="text-xs font-medium text-muted-foreground first-letter:uppercase">
                                    {format(day, "EEEEEE", { locale })}
                                </span>
                                <span className={cn(
                                    "flex size-7 items-center justify-center rounded-full text-sm font-semibold",
                                    isToday(day) && "bg-primary text-primary-foreground",
                                )}>
                                    {format(day, "d")}
                                </span>
                            </button>
                        ))}
                    </div>
                )}

                <div className="relative grid border-t border-transparent pt-2" style={{ gridTemplateColumns: columns, height: gridHeight + 8 }}>
                    <div className="sticky left-0 z-20 bg-card">
                        {hours.map((hour) => (
                            <div key={hour} className="pr-2 text-right text-[11px] text-muted-foreground tabular-nums" style={{ height: ROW }}>
                                <span className="relative -top-2">{String(hour).padStart(2, "0")}:00</span>
                            </div>
                        ))}
                    </div>

                    {days.map((day) => {
                        const dayItems = items.filter((item) => isSameDay(getLessonStart(item.lesson), day))
                        const showNow = isToday(day)
                        const nowTop = ((minutesOf(now) - HOUR_START * 60) / 60) * ROW

                        return (
                            <div key={day.toISOString()} className="relative border-l border-border">
                                {hours.map((hour) => (
                                    onCreateAt ? (
                                        <button
                                            key={hour}
                                            type="button"
                                            onClick={() => onCreateAt(day, hour)}
                                            className={cn("group/slot flex w-full cursor-pointer items-start justify-center border-b border-border/70 pt-1 text-[11px] text-primary opacity-100 hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none", hour === 0 && "border-t")}
                                            style={{ height: ROW }}
                                            aria-label={t("v2.schedule.createAt", { time: `${format(day, "d MMM", { locale })} ${String(hour).padStart(2, "0")}:00` })}
                                        >
                                            <span className="hidden items-center gap-0.5 group-hover/slot:flex group-focus-visible/slot:flex">
                                                <Plus className="size-3" aria-hidden />
                                                {String(hour).padStart(2, "0")}:00
                                            </span>
                                        </button>
                                    ) : (
                                        <div key={hour} className={cn("border-b border-border/70", hour === 0 && "border-t")} style={{ height: ROW }} />
                                    )
                                ))}

                                {dayItems.map(({ lesson, title, phase }) => {
                                    const startMin = Math.max(minutesOf(getLessonStart(lesson)), HOUR_START * 60)
                                    const end = getLessonEnd(lesson)
                                    const endMin = Math.min(
                                        isSameDay(end, day) ? minutesOf(end) : HOUR_END * 60,
                                        HOUR_END * 60,
                                    )
                                    if (endMin <= startMin) return null
                                    const top = ((startMin - HOUR_START * 60) / 60) * ROW + 2
                                    const height = Math.max(((endMin - startMin) / 60) * ROW - 4, 24)
                                    return (
                                        <button
                                            key={lesson.id}
                                            type="button"
                                            onClick={() => onSelect(lesson.id)}
                                            className={cn(
                                                "absolute inset-x-1 z-10 cursor-pointer overflow-hidden rounded-md border border-l-[3px] px-2 py-1 text-left text-xs leading-tight transition-shadow hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                                phaseBlock[phase],
                                                selectedId === lesson.id && "ring-2 ring-primary",
                                            )}
                                            style={{ top, height }}
                                            title={`${title} · ${formatLessonTimeRange(lesson)}`}
                                        >
                                            <span className="block truncate font-semibold">{title}</span>
                                            {height > 34 && <span className="block truncate opacity-80">{formatLessonTimeRange(lesson)}</span>}
                                        </button>
                                    )
                                })}

                                {showNow && nowTop > 0 && nowTop < gridHeight && (
                                    <div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: nowTop }} aria-hidden>
                                        <div className="relative h-0.5 bg-destructive">
                                            <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-destructive" />
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    )
}
