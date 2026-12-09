import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { getDateLocale } from "@/shared/lib/dateLocale"
import { translate } from "@/shared/lib/translate"
import { useTranslation } from "react-i18next"
import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import { ArrowUpRight } from "lucide-react"
import { getRouteLesson } from "@/app/router/routePaths"
import { getLessonEnd, getLessonPhase, getLessonStart, LessonStatusBadge, type LessonData } from "@/entities/lesson"
import { LessonJoinActions, type LessonInfo } from "@/features/lessonKit"
import { cn } from "@/shared/lib/utils"
import { AvatarStack, SubjectTag, subjectColor } from "@/shared/ui/ds"
import { lessonPeople as people } from "../lib/people"

function useNow(intervalMs = 30_000) {
    const [now, setNow] = useState(() => Date.now())
    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), intervalMs)
        return () => window.clearInterval(id)
    }, [intervalMs])
    return now
}

function countdown(ms: number) {
    const min = Math.max(0, Math.round(ms / 60_000))
    if (min < 60) return translate("interface.lesson.min", { v1: min })
    const h = Math.floor(min / 60)
    const m = min % 60
    return m ? translate("interface.lesson.hrMin", { v1: h, v2: m }) : translate("interface.lesson.hr", { v1: h })
}


/** Big "ticket" for the next / live lesson. */
export function LessonHeroTicket({ lesson, info, canEdit, onEdit }: { lesson: LessonData; info: LessonInfo; canEdit: boolean; onEdit?: (lesson: LessonData) => void }) {
    const { t } = useTranslation()
    const now = useNow()
    const phase = getLessonPhase(lesson, now)
    const start = getLessonStart(lesson)
    const end = getLessonEnd(lesson)
    const live = phase === "live"
    const subject = info.group?.subject
    const progress = live ? Math.min(1, (now - start.getTime()) / (end.getTime() - start.getTime())) : 0

    return (
        <article className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="grid gap-5 p-5 md:grid-cols-[1fr_auto] md:items-center md:p-6">
                <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold", live ? "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]" : "bg-accent text-accent-foreground")}>
                            {live && <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden />}
                            {live ? t("interface.lesson.liveNow") : phase === "soon" || phase === "scheduled" ? t("interface.lesson.in", { v1: countdown(start.getTime() - now) }) : t("interface.lesson.waitingToStart")}
                        </span>
                        {subject && <SubjectTag id={subject.id} title={subjectTitle(subject.title)} size="sm" />}
                    </div>
                    <Link to={getRouteLesson(lesson.id)} className="group block">
                        <h2 className="text-xl leading-snug font-semibold tracking-tight group-hover:text-primary md:text-[22px]">
                            {info.title}
                            <ArrowUpRight className="ml-1 inline size-5 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden />
                        </h2>
                    </Link>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                        <span className="num font-medium text-foreground">{format(start, "HH:mm")}–{format(end, "HH:mm")}</span>
                        <span className="first-letter:uppercase">{format(start, "EEEE, d MMMM", { locale: getDateLocale() })}</span>
                        <span className="inline-flex items-center gap-2">
                            <AvatarStack people={people(info)} size="xs" />
                            {lesson.userIds.length}{t("interface.lesson.students")}</span>
                    </div>
                    {live && (
                        <div className="h-1 w-full max-w-md overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={t("interface.lesson.elapsedLessonTime")} aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100}>
                            <div className="h-full rounded-full bg-primary" style={{ width: `${progress * 100}%` }} />
                        </div>
                    )}
                </div>
                <div className="flex flex-col gap-2 md:min-w-52 [&_a]:justify-center [&_button]:justify-center">
                    <LessonJoinActions lesson={lesson} canEdit={canEdit} onEdit={onEdit} layout="stack" />
                </div>
            </div>
        </article>
    )
}

/** Compact row ticket for lists and timelines. */
export function LessonRowTicket({ lesson, info, className, showDate }: { lesson: LessonData; info: LessonInfo; className?: string; showDate?: boolean }) {
    const { t } = useTranslation()
    const start = getLessonStart(lesson)
    const end = getLessonEnd(lesson)
    const subject = info.group?.subject
    const cancelled = lesson.status === "CANCELLED"
    return (
        <Link
            to={getRouteLesson(lesson.id)}
            className={cn(
                "group relative flex items-center gap-4 overflow-hidden rounded-lg border border-border bg-card py-3 pr-4 pl-4 transition-colors hover:bg-surface-2",
                cancelled && "opacity-60",
                className,
            )}
        >
            <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: subjectColor(subject?.id) }} aria-hidden />
            <span className="w-[72px] shrink-0">
                <span className={cn("num block text-sm font-semibold", cancelled && "line-through")}>{format(start, "HH:mm")}</span>
                <span className="num block text-xs text-muted-foreground">{showDate ? format(start, "d MMM", { locale: getDateLocale() }) : t("interface.lesson.until", { v1: format(end, "HH:mm") })}</span>
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{info.title}</span>
                <span className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
                    {subject ? <SubjectTag id={subject.id} title={subjectTitle(subject.title)} size="sm" /> : null}
                    <span className="truncate">{lesson.userIds.length}{t("interface.lesson.students2")}{!lesson.meetLink && lesson.status === "SCHEDULED" ? t("interface.lesson.noCallLink") : ""}</span>
                </span>
            </span>
            <span className="hidden sm:inline-flex"><AvatarStack people={people(info)} size="xs" max={3} /></span>
            <LessonStatusBadge lesson={lesson} />
        </Link>
    )
}
