import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { CalendarCheck, CalendarClock, Mail, MapPin, Pencil, Users, UsersRound } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getRouteLesson, getRouteSettings } from "@/app/router/routePaths"
import { formatLessonTimeRange, formatLessonWhen, getLessonStart, isLessonActive } from "@/entities/lesson"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { useGroups, useLessons, useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { format } from "date-fns"
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/Avatar"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { ErrorState, EmptyState, InlineLoader, Skeleton } from "@/shared/ui/States"

export default function ProfilePage() {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const canEdit = useCanEdit()
    const userData = useAppSelector(getUserFullData)
    const { lessons, isInitialLoading, hasError, reload } = useLessons()
    const { groups } = useGroups()
    const describe = useLessonTitles()

    const stats = useMemo(() => {
        const completed = lessons.filter((lesson) => lesson.status === "COMPLETED")
        const upcoming = lessons.filter((lesson) => isLessonActive(lesson))
        const students = new Set([
            ...lessons.flatMap((lesson) => lesson.userIds),
            ...groups.flatMap((group) => (group.users ?? []).map((user) => user.id)),
        ])
        return { completed, upcoming, students: students.size }
    }, [groups, lessons])

    if (!userData) return <InlineLoader className="min-h-[60vh]" />

    const { name, surname, city, about, avatar } = userData.userInfo
    const fullName = [name, surname].filter(Boolean).join(" ")
    const subjects = [...new Set(groups.map((group) => subjectTitle(group.subject.title)))]

    const tiles = [
        { key: "done", icon: CalendarCheck, label: t("v2.profile.statCompleted"), value: stats.completed.length },
        { key: "next", icon: CalendarClock, label: t("v2.profile.statUpcoming"), value: stats.upcoming.length },
        ...(canEdit ? [{ key: "students", icon: Users, label: t("profile.statStudents"), value: stats.students }] : []),
        { key: "groups", icon: UsersRound, label: t("profile.statGroups"), value: groups.length },
    ]

    const recent = [...stats.completed].sort((a, b) => b.startTime.localeCompare(a.startTime)).slice(0, 6)
    const next = [...stats.upcoming].sort((a, b) => a.startTime.localeCompare(b.startTime)).slice(0, 5)

    if (hasError) return <ErrorState onRetry={reload} />

    return (
        <PageContainer>
            <PageHeader title={t("profile.title")} />

            <section className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="h-20 bg-gradient-to-r from-primary/30 to-primary/10 lg:h-24" aria-hidden />
                <div className="px-5 pb-5">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div className="flex items-end gap-4">
                            <Avatar className="-mt-10 size-20 ring-4 ring-card lg:-mt-12 lg:size-24">
                                {avatar && <AvatarImage src={avatar} alt="" />}
                                <AvatarFallback className="text-xl">{`${name?.[0] ?? ""}${surname?.[0] ?? ""}`}</AvatarFallback>
                            </Avatar>
                            <div className="space-y-1 pb-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-lg font-semibold lg:text-xl">{fullName || userData.user.email}</h2>
                                    <span className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{t(`roles.${userData.user.role}`)}</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                    {city && <span className="flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{city}</span>}
                                    <span className="flex items-center gap-1"><Mail className="size-3.5" aria-hidden />{userData.user.email}</span>
                                </div>
                            </div>
                        </div>
                        <Link to={getRouteSettings("profile")} className={buttonVariants({ variant: "outline" })}>
                            <Pencil className="size-4" />
                            {t("profile.edit")}
                        </Link>
                    </div>

                    <div className="mt-4 space-y-3 border-t border-border pt-4">
                        {about ? (
                            <p className="max-w-3xl text-sm whitespace-pre-wrap text-muted-foreground">{about}</p>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                {t("v2.profile.noAbout")}{" "}
                                <Link to={getRouteSettings("profile")} className="font-medium text-primary hover:underline">{t("v2.profile.addAbout")}</Link>
                            </p>
                        )}
                        {subjects.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium">{t("profile.subjects")}:</span>
                                {subjects.map((subject) => (
                                    <span key={subject} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{subject}</span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {tiles.map((tile) => (
                    <div key={tile.key} className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                            {tile.label}
                            <tile.icon className="size-4" aria-hidden />
                        </div>
                        {isInitialLoading
                            ? <Skeleton className="mt-2 h-7 w-12" />
                            : <p className="mt-1 text-2xl font-semibold tabular-nums">{tile.value}</p>}
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[2fr_1fr] [&>*]:min-w-0">
                <section className="rounded-xl border border-border bg-card p-4 lg:p-5">
                    <h2 className="mb-2 text-base font-semibold">{t("v2.profile.recent")}</h2>
                    {recent.length === 0 ? (
                        <EmptyState compact className="border-none" title={t("v2.profile.recentEmpty")} />
                    ) : (
                        <ul className="divide-y divide-border">
                            {recent.map((lesson) => (
                                <li key={lesson.id}>
                                    <Link to={getRouteLesson(lesson.id)} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-muted/60">
                                        <CalendarCheck className="size-4 shrink-0 text-[var(--status-ok-fg)]" aria-hidden />
                                        <span className="min-w-0 flex-1 truncate text-sm">{t("v2.profile.lessonDone", { title: describe(lesson).title })}</span>
                                        <span className="shrink-0 text-xs text-muted-foreground">{format(getLessonStart(lesson), "d MMM", { locale })}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
                <section className="rounded-xl border border-border bg-card p-4 lg:p-5">
                    <h2 className="mb-2 text-base font-semibold">{t("profile.upcoming")}</h2>
                    {next.length === 0 ? (
                        <EmptyState compact className="border-none" title={t("v2.home.noUpcomingTitle")} />
                    ) : (
                        <ul className="divide-y divide-border">
                            {next.map((lesson) => (
                                <li key={lesson.id}>
                                    <Link to={getRouteLesson(lesson.id)} className="-mx-2 block rounded-lg px-2 py-2.5 hover:bg-muted/60">
                                        <span className="block truncate text-sm font-medium">{describe(lesson).title}</span>
                                        <span className="block text-xs text-muted-foreground first-letter:uppercase">
                                            {formatLessonWhen(lesson, t, locale)} · {formatLessonTimeRange(lesson)}
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </PageContainer>
    )
}
