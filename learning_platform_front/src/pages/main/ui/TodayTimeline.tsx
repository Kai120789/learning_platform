import { useTranslation } from "react-i18next"
import { format } from "date-fns"
import { getLessonEnd, getLessonStart, type LessonData } from "@/entities/lesson"
import type { LessonInfo } from "@/features/lessonKit"
import { LessonRowTicket } from "@/widgets/lessonTicket"

/** Vertical timeline of today's lessons with a highlighter "now" line. */
export function TodayTimeline({ lessons, describe }: { lessons: LessonData[]; describe: (lesson: LessonData) => LessonInfo }) {
    const { t } = useTranslation()
    const now = new Date()
    const nowIndex = lessons.findIndex((lesson) => getLessonStart(lesson) > now)
    return (
        <ol className="relative space-y-2 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border">
            {lessons.map((lesson, index) => {
                const past = getLessonEnd(lesson) <= now
                return (
                    <li key={lesson.id} className="relative pl-6">
                        {index === nowIndex && (
                            <div className="relative -mt-1 mb-3 flex items-center gap-2" aria-label={t("interface.home.currentTime", { v1: format(now, "HH:mm") })}>
                                <span className="absolute -left-6 size-[11px] rounded-full bg-now ring-4 ring-accent" aria-hidden />
                                <span className="num rounded-md bg-now px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">{format(now, "HH:mm")}</span>
                                <span className="h-px flex-1 bg-now" aria-hidden />
                            </div>
                        )}
                        <span className={`absolute top-6 left-0 size-[11px] rounded-full border-2 ${past ? "border-border bg-secondary" : "border-primary bg-card"}`} aria-hidden />
                        <LessonRowTicket lesson={lesson} info={describe(lesson)} className={past ? "opacity-70" : ""} />
                    </li>
                )
            })}
            {nowIndex === -1 && lessons.length > 0 && lessons.every((lesson) => getLessonEnd(lesson) <= now) && (
                <li className="relative flex items-center gap-2 pl-6">
                    <span className="absolute left-0 size-[11px] rounded-full bg-now" aria-hidden />
                    <span className="text-sm text-muted-foreground">{t("interface.home.noMoreLessonsToday")}</span>
                </li>
            )}
        </ol>
    )
}
