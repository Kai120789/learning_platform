import { getDateLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { fetchTutorProfile } from "@/entities/tutor/api/getOneTutor"
import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { addDays, format, isSameDay, isToday, startOfDay, startOfWeek } from "date-fns"
import { CalendarCheck2, ChevronLeft, ChevronRight, Clock3 } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getLessonEnd, getLessonPhase, getLessonStart } from "@/entities/lesson"
import { getUserFullData, formatPersonName, type Person } from "@/entities/user"
import { LessonJoinActions, useLessons, useLessonTitles } from "@/features/lessonKit"
import { getSampleHomework } from "@/shared/demo/extras"
import { dueLabel } from "@/shared/demo/homeworkMeta"
import { cn } from "@/shared/lib/utils"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { PageContainer } from "@/shared/ui/PageHeader"
import { PersonAvatar, PreviewNote, subjectColor } from "@/shared/ui/ds"
import { ErrorState, Skeleton } from "@/shared/ui/States"
import { greeting } from "./greeting"
import { lessonFormat, studentLessonTitle } from "./lessonLabel"

export function StudentHome() {
    const { t } = useTranslation()
    useDocumentTitle(t("interface.home.student.home"))
    const user = useAppSelector(getUserFullData)
    const { lessons, isInitialLoading, hasError, reload } = useLessons()
    const describe = useLessonTitles()
    const now = new Date()

    const sorted = useMemo(() => [...lessons].filter((lesson) => lesson.status !== "CANCELLED").sort((a, b) => a.startTime.localeCompare(b.startTime)), [lessons])
    const next = sorted.find((lesson) => getLessonEnd(lesson) > now && lesson.status !== "COMPLETED")
    const tutorIds = useMemo(() => [...new Set(sorted.map((lesson) => lesson.tutorId))], [sorted])
    const [names, setNames] = useState<Map<number, Person>>(new Map())
    useEffect(() => {
        if (!tutorIds.length) return
        const controller = new AbortController()
        Promise.allSettled(tutorIds.map(id => fetchTutorProfile(id, controller.signal))).then(results => {
            if (controller.signal.aborted) return
            const people = new Map<number, Person>()
            for (const result of results) {
                if (result.status === "fulfilled") {
                    const tutor = result.value?.tutor_info?.tutor
                    if (tutor) people.set(tutor.id, tutor)
                }
            }
            setNames(people)
        })
        return () => controller.abort()
    }, [tutorIds])
    const tutorName = (id: number) => formatPersonName(names.get(id), id, t("interface.home.student.tutor"))
    const [weekOffset, setWeekOffset] = useState(0)
    const [selected, setSelected] = useState(() => startOfDay(now))
    const weekStart = addDays(startOfWeek(now, { weekStartsOn: 1 }), weekOffset * 7)
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
    const dayLessons = sorted.filter((lesson) => isSameDay(getLessonStart(lesson), selected))
    const todo = getSampleHomework(t).filter((item) => item.status === "assigned" || item.status === "returned").slice(0, 3)
    const tiles = [
        { icon: CalendarCheck2, value: sorted.filter((lesson) => lesson.status === "COMPLETED").length, label: t("interface.home.student.completedLessons"), tone: "bg-accent text-primary" },
        { icon: Clock3, value: sorted.filter((lesson) => getLessonStart(lesson) > now).length, label: t("interface.home.student.upcomingLessons"), tone: "bg-secondary text-foreground" },
    ]

    if (hasError) return <ErrorState onRetry={reload} />

    return (
        <PageContainer className="max-w-[1360px]">
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px] [&>*]:min-w-0">
                <div className="space-y-6">
                    {/* Greeting + next lesson (A3) */}
                    <section className="grid gap-6 rounded-xl border border-border bg-card p-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:p-7">
                        <div className="flex min-w-0 flex-col">
                            <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{greeting()}, {user?.userInfo.name}</h1>
                            <Link to="/schedule" className="mt-4 text-sm font-medium text-primary">{t("interface.home.student.openSchedule")}</Link>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lift">
                            {isInitialLoading ? <Skeleton className="h-64 w-full" /> : next ? (
                                <>
                                    <div className="flex items-center justify-between gap-3 px-5 pt-5">
                                        <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                                            {getLessonPhase(next) === "live" ? t("interface.home.student.liveNow") : t("interface.home.student.nextLesson")}
                                        </span>
                                        <span className="text-xs text-muted-foreground">{lessonFormat(describe(next))}</span>
                                    </div>
                                    <div className="space-y-1 px-5 pt-4 pb-5">
                                        <Link to={`/lessons/${next.id}`} className="block text-lg leading-snug font-semibold hover:text-primary">{studentLessonTitle(describe(next))}</Link>
                                        <p className="text-sm text-muted-foreground">{t("interface.home.student.tutor2")}{tutorName(next.tutorId)}</p>
                                        <p className="num pt-2 text-sm font-medium first-letter:uppercase">
                                            {format(getLessonStart(next), "EEEE, d MMMM · HH:mm", { locale: getDateLocale() })}–{format(getLessonEnd(next), "HH:mm")}
                                        </p>
                                        <div className="pt-4 [&_a]:w-full [&_a]:justify-center [&_button]:w-full">
                                            <LessonJoinActions lesson={next} canEdit={false} layout="stack" />
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div className="p-6 text-sm text-muted-foreground">{t("interface.home.student.noUpcomingLessonsYourNextLesson")}</div>
                            )}
                        </div>
                    </section>

                    {/* KPI tiles (A3) */}
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
                        {tiles.map((tile) => (
                            <div key={tile.label} className="flex items-center gap-3.5 rounded-xl border border-border bg-card p-4">
                                <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", tile.tone)} aria-hidden><tile.icon className="size-5" /></span>
                                <span className="min-w-0">
                                    <span className="num block text-[22px] leading-tight font-semibold">{isInitialLoading ? "…" : tile.value}</span>
                                    <span className="block text-[13px] leading-tight text-muted-foreground">{tile.label}</span>
                                </span>
                            </div>
                        ))}
                    </div>


                    <section className="rounded-xl border border-border bg-card p-5">
                        <header className="flex items-center justify-between gap-2">
                            <h2 className="text-lg font-semibold capitalize">{format(weekStart, "LLLL", { locale: getDateLocale() })}</h2>
                            <div className="flex gap-1">
                                <button type="button" aria-label={t("interface.home.student.previousWeek")} onClick={() => setWeekOffset((w) => w - 1)} className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border hover:bg-secondary"><ChevronLeft className="size-4" /></button>
                                <button type="button" aria-label={t("interface.home.student.nextWeek")} onClick={() => setWeekOffset((w) => w + 1)} className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border hover:bg-secondary"><ChevronRight className="size-4" /></button>
                            </div>
                        </header>
                        <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                            {days.map((day) => {
                                const count = sorted.filter((lesson) => isSameDay(getLessonStart(lesson), day)).length
                                const active = isSameDay(day, selected)
                                return (
                                    <button
                                        key={day.toISOString()}
                                        type="button"
                                        onClick={() => setSelected(day)}
                                        aria-pressed={active}
                                        className={cn("flex cursor-pointer flex-col items-center gap-1 rounded-md py-2 transition-colors", active ? "bg-accent text-accent-foreground" : "hover:bg-secondary")}
                                    >
                                        <span className="text-xs text-muted-foreground capitalize">{format(day, "EEEEEE", { locale: getDateLocale() })}</span>
                                        <span className={cn("num text-[15px] font-semibold", isToday(day) && !active && "text-primary")}>{format(day, "d")}</span>
                                        <span className="flex h-1.5 gap-0.5" aria-label={count ? t("interface.home.student.lessons", { v1: count }) : undefined}>
                                            {Array.from({ length: Math.min(count, 3) }, (_, i) => <span key={i} className="size-1.5 rounded-full bg-primary" />)}
                                        </span>
                                    </button>
                                )
                            })}
                        </div>

                        <h3 className="mt-6 text-[15px] font-semibold">{isToday(selected) ? t("interface.home.student.todaySLessons") : t("interface.home.student.lessons2", { v1: format(selected, "EEEEEE, d MMMM", { locale: getDateLocale() }) })}</h3>
                        <ol className="mt-3 space-y-3">
                            {dayLessons.length === 0 && <li className="rounded-lg bg-secondary/60 px-3 py-4 text-center text-sm text-muted-foreground">{t("interface.home.student.noLessonsOnThisDay")}</li>}
                            {dayLessons.map((lesson) => {
                                const info = describe(lesson)
                                const phase = getLessonPhase(lesson)
                                const highlight = phase === "live" || phase === "soon"
                                return (
                                    <li key={lesson.id} className="grid grid-cols-[44px_1fr] gap-3">
                                        <span className="num pt-2 text-sm text-muted-foreground">{format(getLessonStart(lesson), "HH:mm")}</span>
                                        <div className={cn("rounded-r-lg border-l-2 py-2 pr-2 pl-3", highlight ? "bg-accent" : "")} style={{ borderLeftColor: subjectColor(info.group?.subject.id) }}>
                                            <span className="inline-block rounded bg-[var(--status-muted-bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--status-muted-fg)]">{lessonFormat(info)}</span>
                                            <Link to={`/lessons/${lesson.id}`} className="mt-1 block font-semibold hover:text-primary">{studentLessonTitle(info)}</Link>
                                            <p className="text-[13px] text-muted-foreground">{tutorName(lesson.tutorId)}{t("interface.home.student.until")}{format(getLessonEnd(lesson), "HH:mm")}</p>
                                            {highlight && lesson.meetLink && (
                                                <a href={lesson.meetLink} target="_blank" rel="noreferrer" className="mt-2 inline-flex h-8 items-center rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground hover:bg-primary/90">{t("interface.home.student.join")}</a>
                                            )}
                                        </div>
                                    </li>
                                )
                            })}
                        </ol>
                    </section>

                </div>

                <aside className="space-y-6">
                    <section className="rounded-xl border border-border bg-card p-5">
                        <header className="flex items-center justify-between">
                            <h2 className="text-[15px] font-semibold">{t("interface.home.student.homework")}</h2>
                            <Link to="/homework" className="text-sm font-medium text-primary hover:underline">{t("interface.home.student.seeAll")}</Link>
                        </header>
                        <PreviewNote className="mt-2" />
                        <ul className="mt-3 divide-y divide-border">
                            {todo.map((item) => (
                                <li key={item.id}>
                                    <Link to={`/homework/${item.id}`} className="flex items-start justify-between gap-3 py-3 hover:text-primary">
                                        <span className="min-w-0">
                                            <span className="block truncate text-sm font-medium">{item.title}</span>
                                            <span className="text-xs text-muted-foreground">{item.done}{t("interface.home.student.of")}{item.tasks}{t("interface.home.student.problems")}</span>
                                        </span>
                                        <span className={cn("shrink-0 text-xs font-medium", item.status === "returned" ? "text-[var(--status-danger-fg)]" : "text-muted-foreground")}>
                                            {item.status === "returned" ? t("interface.home.student.needsRevision") : dueLabel(item.dueAt).text}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="rounded-xl border border-border bg-card p-5">
                        <h2 className="text-[15px] font-semibold">{t("interface.home.student.myTutors")}</h2>
                        <ul className="mt-3 space-y-3">
                            {tutorIds.map((id) => (
                                <li key={id} className="flex items-center gap-3">
                                    <PersonAvatar name={tutorName(id)} id={id} size="md" />
                                    <Link to={`/tutors/${id}`} className="text-sm font-medium hover:text-primary">{tutorName(id)}</Link>
                                </li>
                            ))}
                            {!isInitialLoading && !tutorIds.length && <li className="text-sm text-muted-foreground">{t("interface.home.student.noLessonsScheduledYet")}</li>}
                        </ul>
                    </section>
                </aside>
            </div>
        </PageContainer>
    )
}
