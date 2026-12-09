import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { addDays, endOfWeek, format, isSameDay, startOfDay } from "date-fns"
import { getRouteLesson } from "@/app/router/routePaths"
import {
    formatLessonTimeRange,
    getLessonStart,
    isLessonActive,
    LessonStatusBadge,
    type LessonData,
} from "@/entities/lesson"
import { ParticipantsStack, type LessonInfo } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"

type LessonsListProps = {
    lessons: LessonData[]
    describe: (lesson: LessonData) => LessonInfo
}

function Row({ lesson, info }: { lesson: LessonData; info: LessonInfo }) {
    const locale = useDateLocale()
    return (
        <li>
            <Link
                to={getRouteLesson(lesson.id)}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60"
            >
                <span className="w-28 shrink-0">
                    <span className="block text-sm font-semibold tabular-nums">{formatLessonTimeRange(lesson)}</span>
                    <span className="block text-xs text-muted-foreground first-letter:uppercase">
                        {format(getLessonStart(lesson), "EEEEEE, d MMM", { locale })}
                    </span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{info.title}</span>
                <ParticipantsStack people={info.people} className="hidden sm:inline-flex" />
                <LessonStatusBadge lesson={lesson} />
            </Link>
        </li>
    )
}

export function LessonsList({ lessons, describe }: LessonsListProps) {
    const { t } = useTranslation()
    const today = startOfDay(new Date())
    const weekEnd = endOfWeek(today, { weekStartsOn: 1 })

    const active = lessons.filter((lesson) => isLessonActive(lesson))
    const past = lessons.filter((lesson) => !isLessonActive(lesson)).reverse()
    const sections = [
        { key: "today", label: t("v2.when.today"), items: active.filter((l) => isSameDay(getLessonStart(l), today)) },
        { key: "tomorrow", label: t("v2.when.tomorrow"), items: active.filter((l) => isSameDay(getLessonStart(l), addDays(today, 1))) },
        {
            key: "week",
            label: t("v2.schedule.thisWeek"),
            items: active.filter((l) => {
                const start = getLessonStart(l)
                return start >= addDays(today, 2) && start <= weekEnd
            }),
        },
        { key: "later", label: t("v2.schedule.later"), items: active.filter((l) => getLessonStart(l) > weekEnd && !isSameDay(getLessonStart(l), addDays(today, 1))) },
    ].filter((section) => section.items.length > 0)

    return (
        <div className="space-y-5">
            {sections.map((section) => (
                <section key={section.key}>
                    <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {section.label} · {section.items.length}
                    </h2>
                    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                        {section.items.map((lesson) => <Row key={lesson.id} lesson={lesson} info={describe(lesson)} />)}
                    </ul>
                </section>
            ))}
            {past.length > 0 && (
                <details className="group">
                    <summary className="cursor-pointer list-none text-xs font-semibold tracking-wide text-muted-foreground uppercase hover:text-foreground">
                        <span className="group-open:hidden">▸ </span>
                        <span className="hidden group-open:inline">▾ </span>
                        {t("v2.schedule.past")} · {past.length}
                    </summary>
                    <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                        {past.slice(0, 50).map((lesson) => <Row key={lesson.id} lesson={lesson} info={describe(lesson)} />)}
                    </ul>
                </details>
            )}
        </div>
    )
}
