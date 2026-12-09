import { getDateLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { addDays, format, isSameDay, isToday, startOfDay } from "date-fns"
import { getLessonStart, type LessonData } from "@/entities/lesson"
import type { LessonInfo } from "@/features/lessonKit"
import { cn } from "@/shared/lib/utils"
import { subjectColor } from "@/shared/ui/ds"

/** 7 days ahead; each day lists its lessons as coloured pills. Stacks on mobile. */
export function WeekStrip({ lessons, describe }: { lessons: LessonData[]; describe: (lesson: LessonData) => LessonInfo }) {
    const { t } = useTranslation()
    const today = startOfDay(new Date())
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i))
    return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
            {days.map((day) => {
                const items = lessons.filter((lesson) => lesson.status !== "CANCELLED" && isSameDay(getLessonStart(lesson), day))
                const current = isToday(day)
                return (
                    <div key={day.toISOString()} className={cn("flex min-h-28 flex-col rounded-xl border p-3 sm:min-h-36", current ? "border-primary/35 bg-accent" : "border-border bg-card")}>
                        <p className="flex items-baseline justify-between gap-1 sm:block">
                            <span className={cn("text-xs capitalize", current ? "font-semibold text-accent-foreground" : "text-muted-foreground")}>{current ? t("interface.home.today") : format(day, "EEEEEE", { locale: getDateLocale() })}</span>
                            <span className="num block text-xl leading-tight font-semibold">{format(day, "d")}</span>
                        </p>
                        <div className="mt-2 flex flex-1 flex-col gap-1.5">
                            {items.length === 0 && <span className="text-xs text-muted-foreground/70">—</span>}
                            {items.map((lesson) => {
                                const info = describe(lesson)
                                return (
                                    <Link
                                        key={lesson.id}
                                        to={`/lessons/${lesson.id}`}
                                        className="block truncate rounded-lg bg-card px-2 py-1.5 text-xs leading-tight shadow-[0_0_0_1px_var(--border)] transition-shadow hover:shadow-[0_0_0_1px_var(--primary)]"
                                        style={{ borderLeft: `3px solid ${subjectColor(info.group?.subject.id)}` }}
                                    >
                                        <span className="num block font-medium">{format(getLessonStart(lesson), "HH:mm")}</span>
                                        <span className="block truncate text-muted-foreground">{info.group?.title ?? info.title}</span>
                                    </Link>
                                )
                            })}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
