import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useParams } from "react-router-dom"
import { addDays } from "date-fns"
import { AlertTriangle, CalendarPlus, Check, CircleCheck, Copy, ExternalLink, Image as ImageIcon, MoreHorizontal, Pencil, Video, X } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getRouteBoard, getRouteSchedule } from "@/app/router/routePaths"
import {
    formatLessonDate,
    formatLessonTimeRange,
    formatLessonWhen,
    getLessonById,
    getLessons,
    getLessonPhase,
    LessonStatusBadge,
    type LessonData,
} from "@/entities/lesson"
import { formatPersonName, personInitials, useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { LessonJoinActions, useLessonActions, useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { cn } from "@/shared/lib/utils"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { Button } from "@/shared/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/shared/ui/DropdownMenu"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, InlineLoader } from "@/shared/ui/States"
import { StatusBadge } from "@/shared/ui/StatusBadge"
import { CreateLessonModal } from "@/widgets/createLessonModal"
import { EditLessonModal } from "@/widgets/editLessonModal"

type Tab = "overview" | "people" | "media"

export default function LessonPage() {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const { lessonId } = useParams()
    const id = Number(lessonId)
    const lessons = useAppSelector(getLessons) ?? []
    const lesson = lessons.find((item) => item.id === id) ?? null
    const validId = Number.isInteger(id) && id > 0
    const [fetchState, setStatus] = useState<"loading" | "ready" | "missing">(lesson ? "ready" : "loading")
    const status = validId ? fetchState : "missing"
    const [tab, setTab] = useState<Tab>("overview")
    const [editing, setEditing] = useState(false)
    const [nextOpen, setNextOpen] = useState(false)
    const actions = useLessonActions()
    const describe = useLessonTitles()

    useEffect(() => {
        if (!validId) return
        let cancelled = false
        dispatch(getLessonById(id)).then((response) => {
            if (cancelled) return
            setStatus(response.meta.requestStatus === "fulfilled" ? "ready" : "missing")
        })
        return () => {
            cancelled = true
        }
    }, [dispatch, id, validId])

    if (!lesson) {
        if (status === "loading") return <InlineLoader className="min-h-[60vh]" />
        return (
            <PageContainer>
                <PageHeader
                    title={t("v2.lessonPage.notFound")}
                    breadcrumbs={[{ label: t("schedule.title"), to: getRouteSchedule() }, { label: t("v2.lessonPage.lesson") }]}
                />
                <EmptyState
                    title={t("v2.lessonPage.notFound")}
                    description={t("v2.lessonPage.notFoundText")}
                    action={<Link to={getRouteSchedule()}><Button variant="outline">{t("v2.lessonPage.toSchedule")}</Button></Link>}
                />
            </PageContainer>
        )
    }

    const info = describe(lesson)
    const phase = getLessonPhase(lesson)
    const active = phase !== "cancelled" && phase !== "completed"

    const copyLink = async () => {
        if (!lesson.meetLink) return
        try {
            await navigator.clipboard.writeText(lesson.meetLink)
            dispatch(notificationActions.addNotification({ message: t("v2.lessonPage.linkCopied"), type: "info" }))
        } catch {
            // clipboard blocked — the link is still visible
        }
    }

    const tabs: { id: Tab; label: string }[] = [
        { id: "overview", label: t("v2.lessonPage.tabOverview") },
        { id: "people", label: t("v2.lessonPage.tabPeople", { count: lesson.userIds.length }) },
        { id: "media", label: t("v2.lessonPage.tabMedia", { count: lesson.mediaItems.length }) },
    ]

    return (
        <PageContainer>
            <PageHeader
                breadcrumbs={[{ label: t("schedule.title"), to: getRouteSchedule() }, { label: info.title }]}
                title={info.title}
                documentTitle={info.title}
                description={
                    <span className="first-letter:uppercase">
                        {formatLessonDate(lesson, locale)} · {formatLessonTimeRange(lesson)} · {t("common.minutes", { count: lesson.duration })}
                    </span>
                }
                actions={
                    <div className="flex items-center gap-2">
                        {phase === "scheduled" || phase === "soon" ? (
                            <StatusBadge tone={phase === "soon" ? "info" : "muted"} className="h-7 px-2.5 text-sm">
                                {formatLessonWhen(lesson, t, locale)}
                            </StatusBadge>
                        ) : (
                            <LessonStatusBadge lesson={lesson} className="h-7 px-2.5 text-sm" />
                        )}
                    </div>
                }
            />

            <div className="flex flex-wrap items-center gap-2">
                <LessonJoinActions lesson={lesson} canEdit={canEdit} onEdit={() => setEditing(true)} size="lg" />
                {canEdit && (
                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger
                            aria-label={t("v2.common.moreActions")}
                            className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-border bg-background hover:bg-muted"
                        >
                            <MoreHorizontal className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56 bg-background">
                            {active && (
                                <DropdownMenuItem className="h-9 cursor-pointer gap-2" onClick={() => setEditing(true)}>
                                    <Pencil className="size-4" />{t("common.edit")}
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="h-9 cursor-pointer gap-2" onClick={() => setNextOpen(true)}>
                                <CalendarPlus className="size-4" />{t("v2.lessonPage.scheduleNext")}
                            </DropdownMenuItem>
                            {active && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem variant="destructive" className="h-9 cursor-pointer gap-2" onClick={() => actions.cancel(lesson)}>
                                        <X className="size-4" />{t("v2.lessonActions.cancel")}
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>

            {phase === "completed" && canEdit && (
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center">
                    <CircleCheck className="size-5 text-[var(--status-ok-fg)]" aria-hidden />
                    <p className="flex-1 text-sm">{t("v2.lessonPage.completedText")}</p>
                    <Button onClick={() => setNextOpen(true)}>
                        <CalendarPlus className="size-4" />{t("v2.lessonPage.scheduleNext")}
                    </Button>
                </div>
            )}

            <div role="tablist" aria-label={t("v2.lessonPage.sections")} className="flex gap-6 overflow-x-auto border-b border-border">
                {tabs.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === item.id}
                        onClick={() => setTab(item.id)}
                        className={cn(
                            "-mb-px cursor-pointer border-b-2 pb-2.5 text-sm whitespace-nowrap transition-colors",
                            tab === item.id ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === "overview" && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr] [&>*]:min-w-0">
                    <div className="space-y-5">
                        {canEdit && active && <Preparation lesson={lesson} onEdit={() => setEditing(true)} onCopy={copyLink} />}
                        <StatusLine lesson={lesson} />
                    </div>
                    <PeopleCard people={info.people} />
                </div>
            )}
            {tab === "people" && <PeopleCard people={info.people} wide />}
            {tab === "media" && <MediaList lesson={lesson} />}

            {canEdit && (
                <>
                    <EditLessonModal isOpen={editing} setIsOpen={setEditing} lesson={lesson} />
                    {nextOpen && (
                        <CreateLessonModal
                            isOpen={nextOpen}
                            setIsOpen={setNextOpen}
                            defaultStartTime={addDays(new Date(lesson.startTime), 7)}
                            presetUserIds={lesson.userIds}
                        />
                    )}
                </>
            )}
        </PageContainer>
    )
}

function Preparation({ lesson, onEdit, onCopy }: { lesson: LessonData; onEdit: () => void; onCopy: () => void }) {
    const { t } = useTranslation()
    const rows = [
        {
            ok: Boolean(lesson.meetLink),
            label: lesson.meetLink ? t("v2.lessonPage.prepLinkOk") : t("v2.lessonPage.prepLinkMissing"),
            detail: lesson.meetLink ?? undefined,
            action: lesson.meetLink
                ? <Button variant="outline" size="sm" onClick={onCopy}><Copy className="size-3.5" />{t("v2.lessonPage.copy")}</Button>
                : <Button variant="outline" size="sm" onClick={onEdit}>{t("v2.common.add")}</Button>,
        },
        {
            ok: Boolean(lesson.boardId),
            label: lesson.boardId ? t("v2.lessonPage.prepBoardOk") : t("v2.lessonPage.prepBoardMissing"),
            action: lesson.boardId
                ? <Link to={getRouteBoard(lesson.boardId, lesson.id)}><Button variant="outline" size="sm"><ExternalLink className="size-3.5" />{t("v2.lesson.openBoard")}</Button></Link>
                : <Button variant="outline" size="sm" onClick={onEdit}>{t("v2.lessonPage.choose")}</Button>,
        },
        {
            ok: lesson.userIds.length > 0,
            label: lesson.userIds.length > 0
                ? t("v2.lessonPage.prepPeopleOk", { count: lesson.userIds.length })
                : t("v2.lessonPage.prepPeopleMissing"),
            action: lesson.userIds.length > 0 ? undefined : <Button variant="outline" size="sm" onClick={onEdit}>{t("v2.common.add")}</Button>,
        },
    ]
    const allOk = rows.every((row) => row.ok)

    return (
        <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-2 text-base font-semibold">
                {allOk ? t("v2.lessonPage.prepReady") : t("v2.lessonPage.prepTitle")}
            </h2>
            <ul className="divide-y divide-border">
                {rows.map((row) => (
                    <li key={row.label} className="flex flex-wrap items-center gap-3 py-2.5">
                        <span
                            className={cn(
                                "flex size-6 shrink-0 items-center justify-center rounded-md",
                                row.ok ? "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]" : "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]",
                            )}
                            aria-hidden
                        >
                            {row.ok ? <Check className="size-3.5" /> : <AlertTriangle className="size-3.5" />}
                        </span>
                        <span className="min-w-0 flex-1 text-sm">
                            {row.label}
                            {row.detail && <span className="block truncate text-xs text-muted-foreground">{row.detail}</span>}
                        </span>
                        {row.action}
                    </li>
                ))}
            </ul>
        </section>
    )
}

function StatusLine({ lesson }: { lesson: LessonData }) {
    const { t } = useTranslation()
    const steps: { key: string; label: string; done: boolean; current: boolean }[] = [
        { key: "s", label: t("lessonStatus.SCHEDULED"), done: lesson.status !== "SCHEDULED", current: lesson.status === "SCHEDULED" },
        { key: "p", label: t("lessonStatus.IN_PROCESS"), done: lesson.status === "COMPLETED", current: lesson.status === "IN_PROCESS" },
        { key: "c", label: t("lessonStatus.COMPLETED"), done: lesson.status === "COMPLETED", current: lesson.status === "COMPLETED" },
    ]

    return (
        <section className="rounded-xl border border-border bg-card p-4">
            <h2 className="mb-3 text-base font-semibold">{t("v2.lessonPage.statusTitle")}</h2>
            {lesson.status === "CANCELLED" ? (
                <StatusBadge tone="danger">{t("lessonStatus.CANCELLED")}</StatusBadge>
            ) : (
                <ol className="flex flex-wrap items-center gap-2 text-sm">
                    {steps.map((step, index) => (
                        <li key={step.key} className="flex items-center gap-2">
                            {index > 0 && <span className="text-muted-foreground" aria-hidden>→</span>}
                            <StatusBadge tone={step.current ? "info" : step.done ? "ok" : "muted"}>
                                {step.done && !step.current ? "✓ " : ""}{step.label}
                            </StatusBadge>
                        </li>
                    ))}
                </ol>
            )}
            <p className="mt-3 text-xs text-muted-foreground">{t("v2.lessonPage.statusHint")}</p>
        </section>
    )
}

function PeopleCard({ people, wide }: { people: ReturnType<ReturnType<typeof useLessonTitles>>["people"]; wide?: boolean }) {
    const { t } = useTranslation()
    return (
        <section className={cn("rounded-xl border border-border bg-card p-4", wide && "max-w-2xl")}>
            <h2 className="mb-2 text-base font-semibold">{t("lessons.participants")}</h2>
            {people.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("v2.lesson.noParticipants")}</p>
            ) : (
                <ul className="divide-y divide-border">
                    {people.map(({ id, person }) => (
                        <li key={id} className="flex items-center gap-3 py-2.5">
                            <Avatar className="size-8">
                                <AvatarFallback className="text-xs">{personInitials(person)}</AvatarFallback>
                            </Avatar>
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium">{formatPersonName(person, id, t("v2.lesson.student"))}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                    {person?.tgUsername ? `@${person.tgUsername.replace(/^@/, "")}` : t("groups.noUsername")}
                                </span>
                            </span>
                            {person?.tgUsername && (
                                <a
                                    href={`https://t.me/${person.tgUsername.replace(/^@/, "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-sm font-medium text-primary hover:underline"
                                >
                                    Telegram ↗
                                </a>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

function MediaList({ lesson }: { lesson: LessonData }) {
    const { t } = useTranslation()
    if (lesson.mediaItems.length === 0) {
        return <EmptyState compact title={t("v2.lessonPage.mediaEmpty")} description={t("v2.lessonPage.mediaEmptyHint")} />
    }
    return (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lesson.mediaItems.map((item) => (
                <li key={item.id}>
                    <a
                        href={item.s3Link}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 hover:bg-muted/60"
                    >
                        {item.type === "VIDEO" ? <Video className="size-5" /> : <ImageIcon className="size-5" />}
                        <span className="truncate text-sm">{item.s3Link.split("/").pop()}</span>
                    </a>
                </li>
            ))}
        </ul>
    )
}
