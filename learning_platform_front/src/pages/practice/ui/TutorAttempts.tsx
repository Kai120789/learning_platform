import { useEffect, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, ChevronRight, ClipboardCheck, History, RefreshCw, Search, X } from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { studentDirectory } from "@/entities/practice/access"
import { practiceApi, type Attempt, type PendingAttempt, type Practice } from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { TutorReview } from "./TutorReview"
import type { GroupResponse } from "@/entities/group/types/types"
import { PracticeStatus } from "./PracticeStatus"

function useDirectory() {
    const { t } = useTranslation()
    const [groups, setGroups] = useState<GroupResponse[]>([])
    const [names, setNames] = useState(new Map<number, string>())
    useEffect(() => {
        const controller = new AbortController()
        studentDirectory(controller.signal)
            .then(({ people, groups }) => {
                if (controller.signal.aborted) return
                const result = new Map<number, string>()
                for (const student of people.values()) {
                    result.set(student.id, [student.name, student.surname].filter(Boolean).join(" "))
                }
                setNames(result)
                setGroups(groups)
            })
            .catch(() => {
                // Attempts are still available by student ID if the directory is offline.
            })
        return () => controller.abort()
    }, [])
    const name = (id: number | null) =>
        id == null ? t("tutorAttempts.unknown") : names.get(id) || t("access.unknown", { id })
    return { name, groups }
}

function date(value: string, language: string) {
    return new Date(value).toLocaleString(language, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    })
}

type Row = {
    practiceId: number
    practiceTitle?: string
    attemptId: number
    number: number
    studentId?: number
    student: string
    status: Attempt["status"]
    time: string | null
    score?: number | null
}

type FeedProps = {
    tabs?: ReactNode
    studentFilter?: ReactNode
    groups?: GroupResponse[]
    rows: Row[]
    loading: boolean
    failed?: boolean
    reload: () => void
}

function AttemptFeed({ groups, tabs, studentFilter, rows, loading, failed, reload }: FeedProps) {
    const { t, i18n } = useTranslation()
    const [params, setParams] = useSearchParams()
    const queue = !!tabs
    const query = params.get("q") ?? ""
    const status = queue ? "" : (params.get("status") ?? "")
    const search = query.trim().toLowerCase()
    const group = queue ? params.get("group") : null
    const members = groups?.find((g) => String(g.id) === group)?.users
    const visible = rows.filter(
        (row) =>
            (!status || row.status === status) &&
            (!group || members?.some((user) => user.id === row.studentId)) &&
            [row.student, row.practiceTitle].some((value) => value?.toLowerCase().includes(search)),
    )
    const queueIds = queue ? visible.map((entry) => entry.attemptId) : undefined
    function filter(key: string, value: string) {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        setParams(next, { replace: true })
    }
    const label = t(queue ? "tutorAttempts.searchQueue" : "tutorAttempts.search")
    return (
        <>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                {tabs ?? (
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                            {t("practice.attempts")}
                            {!loading && !failed && (
                                <span className="num rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                                    {visible.length}
                                </span>
                            )}
                        </h2>
                        {studentFilter}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-0 flex-1 md:w-64 md:flex-auto">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                            aria-hidden
                        />
                        <Input
                            type="search"
                            autoComplete="off"
                            className="h-9 pl-9 text-sm"
                            placeholder={label}
                            aria-label={label}
                            value={query}
                            onChange={(e) => filter("q", e.target.value)}
                        />
                    </div>
                    {queue && (!!groups?.length || group) && (
                        <NativeSelect
                            containerClassName="w-auto max-[520px]:order-last max-[520px]:w-full"
                            className="h-9 max-w-48 text-sm max-[520px]:max-w-none"
                            value={group ?? ""}
                            aria-label={t("access.group")}
                            onChange={(e) => filter("group", e.target.value)}
                        >
                            <option value="">{t("review.groups")}</option>
                            {groups?.map((g) => (
                                <option key={g.id} value={g.id}>
                                    {g.title}
                                </option>
                            ))}
                        </NativeSelect>
                    )}
                    {!queue && (
                        <NativeSelect
                            containerClassName="w-auto max-[520px]:order-last max-[520px]:w-full"
                            className="h-9 text-sm"
                            value={status}
                            aria-label={t("tutorAttempts.status")}
                            onChange={(e) => filter("status", e.target.value)}
                        >
                            <option value="">{t("tutorAttempts.all")}</option>
                            {["IN_PROGRESS", "SUBMITTED", "CHECKED", "RETURNED"].map((value) => (
                                <option value={value} key={value}>
                                    {t("practice." + value)}
                                </option>
                            ))}
                        </NativeSelect>
                    )}
                    <Button
                        variant="outline"
                        size="icon"
                        disabled={loading}
                        onClick={reload}
                        aria-label={t("tutorAttempts.reload")}
                        title={t("tutorAttempts.reload")}
                    >
                        <RefreshCw className={loading ? "animate-spin" : undefined} />
                    </Button>
                </div>
            </div>
            {loading ? (
                <ListSkeleton />
            ) : failed ? (
                <ErrorState onRetry={reload} />
            ) : !visible.length ? (
                <EmptyState
                    icon={queue ? <ClipboardCheck /> : <History />}
                    title={t(
                        search || status || group
                            ? "practice.noResults"
                            : queue
                              ? "tutorAttempts.emptyQueue"
                              : "tutorAttempts.empty",
                    )}
                    action={
                        search || status || group ? (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    const next = new URLSearchParams(params)
                                    next.delete("q")
                                    next.delete("status")
                                    next.delete("group")
                                    setParams(next, { replace: true })
                                }}
                            >
                                {t("tutorAttempts.clear")}
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <ul className="divide-y rounded-xl border bg-card">
                    {visible.map((row) => {
                        const next = new URLSearchParams(params)
                        next.set("attempt", String(row.attemptId))
                        const number = t("attempt.number", { n: row.number })
                        const initials = row.student
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((s) => s[0])
                            .join("")
                        return (
                            <li key={row.attemptId}>
                                <Link
                                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl p-4 text-sm hover:bg-surface-2 sm:px-5 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
                                    state={queue ? { remaining: queueIds } : undefined}
                                    to={getRoutePracticeDetail(row.practiceId) + "?" + next}
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span
                                            aria-hidden
                                            className="hidden size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground sm:grid"
                                        >
                                            {initials}
                                        </span>
                                        <div className="min-w-0 space-y-1">
                                            <p className="line-clamp-2 font-semibold [overflow-wrap:anywhere] group-hover:text-accent-foreground">
                                                {row.practiceTitle || row.student}
                                            </p>
                                            <p className="text-[13px] text-muted-foreground [overflow-wrap:anywhere]">
                                                {row.practiceTitle && row.student + " · "}
                                                {number}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] sm:max-md:pl-[52px] md:justify-end">
                                        {row.score != null && (
                                            <span className="font-medium">
                                                {t("practice.points", { count: row.score })}
                                            </span>
                                        )}
                                        {row.time && (
                                            <time dateTime={row.time} className="num text-muted-foreground">
                                                {date(row.time, i18n.language)}
                                            </time>
                                        )}
                                    </div>
                                    {!queue && (
                                        <div className="flex justify-start sm:max-md:pl-[52px] md:w-36 md:justify-end">
                                            <PracticeStatus status={row.status} />
                                        </div>
                                    )}
                                    <ChevronRight className="col-start-2 row-start-1 row-span-3 size-4 text-muted-foreground group-hover:text-accent-foreground md:col-start-4 md:row-span-1" />
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}
        </>
    )
}

export function PendingAttempts({
    tabs,
    queue,
}: {
    tabs: ReactNode
    queue: ReturnType<typeof usePractice<PendingAttempt[] | null>>
}) {
    const { name, groups } = useDirectory()
    const rows = (queue.data ?? []).map(
        (entry): Row => ({
            practiceId: entry.practice_id,
            practiceTitle: entry.practice_title,
            attemptId: entry.practice_attempt_id,
            number: entry.attempt_number,
            studentId: entry.student_id,
            student: name(entry.student_id),
            time: entry.submitted_at,
            status: "SUBMITTED",
        }),
    )
    return <AttemptFeed groups={groups} tabs={tabs} rows={rows} {...queue} />
}

export function TutorAttempts({ id }: { id: number }) {
    const { t, i18n } = useTranslation()
    const [params, setParams] = useSearchParams()
    const attempt = Number(params.get("attempt"))
    const student = Number(params.get("student"))
    const pending = params.has("pending")
    const { name } = useDirectory()
    const navigate = useNavigate()
    const location = useLocation()
    const practice = usePractice<Practice>("/" + id)
    const path = "/" + id + "/attempt"
    const list = usePractice<Attempt[] | null>(attempt ? null : path)
    const detail = usePractice<Attempt>(attempt ? path + "/" + attempt : null)
    const base = getRoutePracticeDetail(id)
    const from = new URLSearchParams(params)
    from.delete("attempt")
    if (!pending) from.set("attempts", "1")
    const back = attempt ? (pending ? getRoutePractice() : base) + "?" + from : base
    const backLabel = t(
        attempt ? (pending ? "tutorAttempts.pending" : "practice.attempts") : "attempt.overview",
    )
    if (practice.loading || detail.loading) return <ListSkeleton />
    const row = practice.data
    const data = detail.data
    if (!row || practice.failed || (attempt && (detail.failed || !data)))
        return (
            <>
                <Link className="inline-flex items-center gap-2 text-sm text-accent-foreground" to={back}>
                    <ArrowLeft className="size-4" />
                    {backLabel}
                </Link>
                <ErrorState
                    onRetry={() => {
                        practice.reload()
                        if (attempt) detail.reload()
                    }}
                />
            </>
        )
    const crumbs = [
        { label: t("practice.practices"), to: getRoutePractice() },
        { label: row.title, to: base },
    ]
    if (attempt && data) {
        const stamp = data.submitted_at ?? data.started_at
        return (
            <>
                <PageHeader
                    breadcrumbs={[
                        ...(pending
                            ? [crumbs[0], { label: backLabel, to: back }, crumbs[1]]
                            : [...crumbs, { label: backLabel, to: back }]),
                        { label: t("attempt.number", { n: data.attempt_number }) },
                    ]}
                    title={name(data.student_id)}
                    description={t(data.submitted_at ? "attempt.sent" : "tutorAttempts.started", {
                        date: date(stamp, i18n.language),
                    })}
                    actions={
                        <>
                            <PracticeStatus status={data.status} />
                            {data.score != null && (
                                <strong>{t("practice.points", { count: data.score })}</strong>
                            )}
                        </>
                    }
                />
                <TutorReview
                    key={data.id}
                    path={path + "/" + attempt}
                    data={data}
                    prompts={row.practice_items}
                    reload={async () => {
                        if (pending && data.status === "SUBMITTED") {
                            const remaining: number[] | undefined = location.state?.remaining
                            const queue = await practiceApi
                                .read<
                                    PendingAttempt[] | null
                                >("/attempt/pending", new AbortController().signal)
                                .catch(() => null)
                            const next = queue?.find(
                                (entry) =>
                                    entry.practice_attempt_id !== attempt &&
                                    (!remaining || remaining.includes(entry.practice_attempt_id)),
                            )
                            if (next) {
                                const query = new URLSearchParams(params)
                                query.set("attempt", String(next.practice_attempt_id))
                                navigate(getRoutePracticeDetail(next.practice_id) + "?" + query, {
                                    replace: true,
                                    state: remaining
                                        ? {
                                              remaining: remaining.filter(
                                                  (id) => id !== next.practice_attempt_id,
                                              ),
                                          }
                                        : undefined,
                                })
                                return
                            }
                        }
                        detail.reload()
                    }}
                />
            </>
        )
    }
    const rows = (list.data ?? [])
        .filter((entry) => !student || entry.student_id === student)
        .map(
            (entry): Row => ({
                practiceId: id,
                attemptId: entry.id,
                number: entry.attempt_number,
                student: name(entry.student_id),
                time: entry.submitted_at ?? entry.started_at,
                score: entry.score,
                status: entry.status,
            }),
        )
    return (
        <>
            <PageHeader breadcrumbs={[...crumbs, { label: t("practice.attempts") }]} title={row.title} />
            <AttemptFeed
                rows={rows}
                {...list}
                studentFilter={
                    !!student && (
                        <Button
                            variant="secondary"
                            size="sm"
                            className="max-w-full"
                            aria-label={t("tutorAttempts.removeStudent", { name: name(student) })}
                            onClick={() => {
                                const next = new URLSearchParams(params)
                                next.delete("student")
                                setParams(next, { replace: true })
                            }}
                        >
                            <span className="truncate">{name(student)}</span> <X />
                        </Button>
                    )
                }
            />
        </>
    )
}
