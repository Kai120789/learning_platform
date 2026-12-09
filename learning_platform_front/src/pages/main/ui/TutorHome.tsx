import { subjectLabel } from "@/entities/subject/lib/subjectLabel"
import { getDateLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { addDays, format, formatDistanceToNowStrict, isSameDay, isToday, startOfDay, startOfWeek } from "date-fns"
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock3, ClipboardCheck, Plus } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getLessonEnd, getLessonPhase, getLessonStart, LessonStatusBadge, type LessonData } from "@/entities/lesson"
import { getUserFullData } from "@/entities/user"
import { LessonJoinActions, useLessons, useLessonTitles } from "@/features/lessonKit"
import { getSampleHomework, getSampleRequests } from "@/shared/demo/extras"
import { cn } from "@/shared/lib/utils"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { Button } from "@/shared/ui/button"
import { PageContainer } from "@/shared/ui/PageHeader"
import { AvatarStack, PersonAvatar, PreviewNote, ProgressBar } from "@/shared/ui/ds"
import { ErrorState, ListSkeleton } from "@/shared/ui/States"
import { CreateLessonModal } from "@/widgets/createLessonModal"
import { EditLessonModal } from "@/widgets/editLessonModal"
import { lessonFormat } from "./lessonLabel"

export function TutorHome() {
    const { t } = useTranslation()
    useDocumentTitle(t("interface.home.tutor.home"))
    const user = useAppSelector(getUserFullData)
    const { lessons, isInitialLoading, hasError, reload } = useLessons()
    const describe = useLessonTitles()
    const [createOpen, setCreateOpen] = useState(false)
    const [editing, setEditing] = useState<LessonData | null>(null)
    const now = new Date()

    const sorted = useMemo(() => [...lessons].sort((a, b) => a.startTime.localeCompare(b.startTime)), [lessons])
    const [weekOffset, setWeekOffset] = useState(0)
    const [selected, setSelected] = useState(() => startOfDay(now))
    const weekStart = addDays(startOfWeek(now, { weekStartsOn: 1 }), weekOffset * 7)
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
    const dayLessons = sorted.filter((lesson) => isSameDay(getLessonStart(lesson), selected))
    const firstOpen = dayLessons.find((lesson) => getLessonEnd(lesson) > now && lesson.status !== "CANCELLED")?.id ?? dayLessons[0]?.id
    const [openId, setOpenId] = useState<number | null | undefined>(undefined)
    const expanded = openId === undefined ? firstOpen : openId
    const todayCount = sorted.filter((lesson) => isToday(getLessonStart(lesson)) && lesson.status !== "CANCELLED").length
    const homework = getSampleHomework(t)
    const tutorRequests = getSampleRequests(t)
    const toReview = homework.filter((item) => item.status === "review")

    const monthLessons = sorted.filter((lesson) => format(getLessonStart(lesson), "yyyy-MM") === format(now, "yyyy-MM") && lesson.status !== "CANCELLED")
    const stats = [
        { value: new Set(monthLessons.flatMap((lesson) => lesson.userIds)).size, label: t("interface.home.tutor.studentsThisMonth") },
        { value: monthLessons.length, label: t("interface.home.tutor.lessonsThisMonth") },
        { value: monthLessons.filter((lesson) => lesson.status === "COMPLETED").length, label: t("interface.home.tutor.completed") },
    ]

    if (hasError) return <ErrorState onRetry={reload} />

    return (
        <PageContainer className="max-w-[1360px]">
            <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_340px] [&>*]:min-w-0">
                <div className="space-y-6">
                    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{t("interface.home.tutor.welcomeBack")}{user?.userInfo.name}!</h1>
                            <p className="mt-1 text-[15px] text-muted-foreground">{t("v2.home.todayLessons", { count: todayCount })}.
                            </p>
                        </div>
                        <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{t("interface.home.tutor.newLesson")}</Button>
                    </header>

                    {/* Outlined stat boxes (A1) */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {stats.map((stat) => (
                            <div key={stat.label} className="rounded-xl border border-primary/40 bg-card px-5 py-4">
                                <p className="num text-[30px] leading-tight font-semibold">{isInitialLoading ? "…" : stat.value}</p>
                                <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
                            </div>
                        ))}
                    </div>

                    {/* Week schedule with day pills (A1) */}
                    <section className="rounded-xl border border-border bg-card">
                        <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
                            <h2 className="text-[15px] font-semibold">{t("interface.home.tutor.weeklySchedule")}</h2>
                            <div className="flex items-center gap-1 text-sm">
                                <button type="button" aria-label={t("interface.home.tutor.previousWeek")} onClick={() => setWeekOffset((w) => w - 1)} className="flex size-8 cursor-pointer items-center justify-center rounded-lg hover:bg-secondary"><ChevronLeft className="size-4" /></button>
                                <span className="num min-w-32 text-center font-medium">{format(days[0], "d MMM", { locale: getDateLocale() })} – {format(days[6], "d MMM", { locale: getDateLocale() })}</span>
                                <button type="button" aria-label={t("interface.home.tutor.nextWeek")} onClick={() => setWeekOffset((w) => w + 1)} className="flex size-8 cursor-pointer items-center justify-center rounded-lg hover:bg-secondary"><ChevronRight className="size-4" /></button>
                            </div>
                        </header>
                        <div className="grid grid-cols-7 gap-1 p-3 sm:gap-2 sm:p-4">
                            {days.map((day) => {
                                const count = sorted.filter((lesson) => lesson.status !== "CANCELLED" && isSameDay(getLessonStart(lesson), day)).length
                                const active = isSameDay(day, selected)
                                return (
                                    <button
                                        key={day.toISOString()}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => { setSelected(day); setOpenId(undefined) }}
                                        className={cn(
                                            "mx-auto flex w-full max-w-[76px] cursor-pointer flex-col items-center gap-1 rounded-xl py-3 transition-colors",
                                            active ? "bg-primary text-primary-foreground" : isToday(day) ? "bg-accent text-accent-foreground" : "hover:bg-secondary",
                                        )}
                                    >
                                        <span className={cn("text-xs capitalize", active ? "text-primary-foreground/80" : "text-muted-foreground")}>{isToday(day) ? t("interface.home.tutor.today2") : format(day, "EEEEEE", { locale: getDateLocale() })}</span>
                                        <span className="num text-lg font-semibold">{format(day, "d")}</span>
                                        <span className={cn("num text-[11px]", active ? "text-primary-foreground/80" : "text-muted-foreground")}>{count ? t("interface.home.tutor.lessons3", { v1: count }) : "—"}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </section>

                    {/* Day lessons as accordion (A1 "Upcoming sessions") */}
                    <section className="space-y-3">
                        <h2 className="text-[15px] font-semibold first-letter:uppercase">
                            {isToday(selected) ? t("interface.home.tutor.todaySLessons") : format(selected, "EEEE, d MMMM", { locale: getDateLocale() })} <span className="font-normal text-muted-foreground">({dayLessons.length})</span>
                        </h2>
                        {isInitialLoading ? <ListSkeleton rows={3} /> : dayLessons.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-border bg-card px-5 py-8 text-center text-sm text-muted-foreground">{t("interface.home.tutor.noLessonsOnThisDay")}<button type="button" className="cursor-pointer font-medium text-primary hover:underline" onClick={() => setCreateOpen(true)}>{t("interface.home.tutor.scheduleALesson")}</button>
                            </div>
                        ) : dayLessons.map((lesson) => {
                            const info = describe(lesson)
                            const open = expanded === lesson.id
                            const live = getLessonPhase(lesson) === "live"
                            return (
                                <article key={lesson.id} className={cn("rounded-xl border bg-card", live ? "border-primary/50" : "border-border")}>
                                    <button
                                        type="button"
                                        aria-expanded={open}
                                        onClick={() => setOpenId(open ? null : lesson.id)}
                                        className="flex w-full cursor-pointer flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-left"
                                    >
                                        <span className="inline-flex items-center gap-2 text-sm font-medium"><CalendarDays className="size-4 text-muted-foreground" aria-hidden />{format(getLessonStart(lesson), "EEEEEE, d MMM", { locale: getDateLocale() })}</span>
                                        <span className="num inline-flex items-center gap-2 text-sm font-medium"><Clock3 className="size-4 text-muted-foreground" aria-hidden />{format(getLessonStart(lesson), "HH:mm")} – {format(getLessonEnd(lesson), "HH:mm")}</span>
                                        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{info.group?.title ?? info.title}</span>
                                        <LessonStatusBadge lesson={lesson} />
                                        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
                                    </button>
                                    {open && (
                                        <div className="space-y-4 border-t border-border px-5 py-4">
                                            <div className="flex items-start gap-3">
                                                {info.people.length > 1 ? (
                                                    <AvatarStack people={info.people.map((p) => ({ id: p.id, name: p.person ? `${p.person.name} ${p.person.surname}` : t("interface.home.tutor.student") }))} />
                                                ) : (
                                                    <PersonAvatar name={info.group?.title ?? info.title} id={info.people[0]?.id} size="md" />
                                                )}
                                                <div className="min-w-0">
                                                    <Link to={`/lessons/${lesson.id}`} className="font-semibold hover:text-primary">{lessonFormat(info)} · {info.group?.title ?? info.title}</Link>
                                                    <p className="text-sm text-muted-foreground">{info.group && subjectLabel(info.group.subject)}</p>
                                                </div>
                                            </div>
                                            {info.group?.description && (
                                                <div>
                                                    <p className="text-xs font-medium text-muted-foreground">{t("interface.home.tutor.note")}</p>
                                                    <p className="mt-0.5 text-sm">{info.group.description}</p>
                                                </div>
                                            )}
                                            <div>
                                                <p className="text-xs font-medium text-muted-foreground">{t("interface.home.tutor.callLink")}</p>
                                                <p className="mt-0.5 truncate text-sm italic">{lesson.meetLink ?? t("interface.home.tutor.notSet")}</p>
                                            </div>
                                            <LessonJoinActions lesson={lesson} canEdit onEdit={setEditing} />
                                        </div>
                                    )}
                                </article>
                            )
                        })}
                    </section>
                </div>

                {/* Right rail (A1 "Messages" / "Milestones") */}
                <aside className="space-y-8 xl:border-l xl:border-border xl:pl-8">
                    <section>
                        <header className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold">{t("interface.home.tutor.newRequests")}</h2>
                            <Link to="/groups" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t("interface.home.tutor.seeAll")}</Link>
                        </header>
                        <PreviewNote className="mt-1" />
                        <ul className="mt-3 space-y-1">
                            {tutorRequests.map((request) => (
                                <li key={request.id} className="flex gap-3 rounded-lg py-3">
                                    <PersonAvatar name={request.name} id={request.studentId} size="md" />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-baseline justify-between gap-2">
                                            <p className="truncate font-medium">{request.name}</p>
                                            <span className="shrink-0 text-xs text-muted-foreground">{formatDistanceToNowStrict(new Date(request.at), { locale: getDateLocale() })}</span>
                                        </div>
                                        <p className="truncate text-sm text-muted-foreground">{request.offer}</p>
                                        <p className="truncate text-xs text-muted-foreground">«{request.note}»</p>
                                        <div className="mt-2 flex gap-2">
                                            <Button disabled size="xs">{t("interface.home.tutor.accept")}</Button>
                                            <Button disabled size="xs" variant="ghost">{t("interface.home.tutor.decline")}</Button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section>
                        <header className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold">{t("interface.home.tutor.forReview")}</h2>
                            <Link to="/homework" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{t("interface.home.tutor.seeAll")}</Link>
                        </header>
                        <PreviewNote className="mt-1" />
                        <ul className="mt-3 space-y-4">
                            {toReview.concat(homework.filter((item) => item.status === "assigned").slice(0, 1)).map((item) => (
                                <li key={item.id}>
                                    <Link to={`/homework/${item.id}`} className="group flex gap-3">
                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border text-primary" aria-hidden><ClipboardCheck className="size-4" /></span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium group-hover:text-primary">{item.title}</span>
                                            <ProgressBar value={item.submitted / item.total} className="mt-2 h-1.5" />
                                            <span className="mt-1.5 block text-xs text-muted-foreground">{item.group}{t("interface.home.tutor.submitted")}{item.submitted}{t("interface.home.tutor.of")}{item.total}</span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                </aside>
            </div>

            <CreateLessonModal isOpen={createOpen} setIsOpen={setCreateOpen} />
            <EditLessonModal isOpen={editing !== null} setIsOpen={(open) => { if (!open) setEditing(null) }} lesson={editing} />
        </PageContainer>
    )
}
