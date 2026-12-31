import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom"
import {
    ArrowLeft,
    CircleCheck,
    Clock3,
    ArrowRight,
    CalendarClock,
    ChevronRight,
    ClipboardList,
    History,
    Play,
    Repeat2,
    Timer,
} from "lucide-react"
import { PracticeSubject } from "./PracticeSubject"
import { useLibraryReturn } from "@/entities/practice/useLibrary"
import { getRoutePracticeDetail } from "@/app/router/routePaths"
import { practiceApi, type Attempt, type Preview, type Session } from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { Button } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { recentQuestions } from "@/entities/practice/attemptQuestions"
import { PracticeStatus } from "./PracticeStatus"
import { AttemptReview } from "./AttemptReview"
import { AttemptPage } from "./AttemptPage"

function date(value: string, lang: string) {
    return new Date(value).toLocaleString(lang, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    })
}

export function StudentPractice({ id }: { id: number }) {
    const [params] = useSearchParams()
    const attempt = params.get("attempt")
    if (attempt === "current") return <Current id={id} />
    if (attempt && Number(attempt) > 0) return <Result key={attempt} id={id} attempt={Number(attempt)} />
    return <Overview id={id} />
}

function Current({ id }: { id: number }) {
    const { t } = useTranslation()
    const { data, loading, failed, reload } = usePractice<Session>("/" + id + "/attempt/current")
    if (loading) return <ListSkeleton />
    if (failed || !data?.attempt)
        return (
            <>
                <Link className="text-sm text-accent-foreground" to={getRoutePracticeDetail(id)}>
                    {t("attempt.overview")}
                </Link>
                <ErrorState
                    title={t("attempt.unavailable")}
                    description={t("attempt.checkHistory")}
                    onRetry={reload}
                />
            </>
        )
    return <AttemptPage key={data.attempt.id} session={data} />
}

function pendingHistory(data: Attempt[] | null) {
    return data?.some((item) => item.status === "SUBMITTED") ?? false
}

function pendingResult(data: Session | Attempt) {
    return !!data && ("attempt" in data ? data.attempt : data)?.status === "SUBMITTED"
}

// The student API has no preview-by-ID route. Revalidate the source page first.
// A direct link or a practice that moved out of a filter needs the legacy list.
function useStudentPreview(id: number, enabled = true) {
    const { state } = useLocation()
    const source = state?.previewPath
    const page = usePractice<{ practices: Preview[] }>(enabled && source ? source : null)
    const row = page.data?.practices?.find(item => item.practice_id === id)
    const fallback = usePractice<Preview[]>(enabled && !row && !page.loading && !page.failed ? "/student" : null)
    return {
        row: row ?? fallback.data?.find(item => item.practice_id === id),
        loading: page.loading || fallback.loading,
        failed: page.failed || fallback.failed,
        reload: page.failed ? page.reload : fallback.reload,
    }
}

function Overview({ id }: { id: number }) {
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const history = usePractice<Attempt[]>("/" + id + "/attempt/my", pendingHistory)
    const preview = useStudentPreview(id)
    const library = useLibraryReturn()
    const { state } = useLocation()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const attempts = history.data ?? []
    const latest = attempts[0]
    const row = preview.row
    const expires = latest?.status === "IN_PROGRESS" ? latest.expires_at : null
    useEffect(() => {
        const next = [expires, row?.start_time, row?.access_end_time]
            .map((value) => (value ? Date.parse(value) : 0))
            .filter((time) => time > now)
        if (!next.length) return
        const timer = window.setTimeout(
            () => setNow(Date.now()),
            Math.min(2147483647, Math.min(...next) - now),
        )
        return () => window.clearTimeout(timer)
    }, [expires, row, now])
    if (preview.loading || history.loading) return <ListSkeleton />
    if (preview.failed || history.failed)
        return (
            <ErrorState
                onRetry={() => {
                    history.reload()
                    preview.reload()
                }}
            />
        )
    if (!row)
        return (
            <EmptyState
                title={t("interface.practice.notFound")}
                action={<Link to={library}>{t("practice.back")}</Link>}
            />
        )
    const max = row.max_attempts == null ? null : row.max_attempts + row.additional_attempts
    const before = row.start_time && Date.parse(row.start_time) > now
    const closed = row.access_end_time && Date.parse(row.access_end_time) <= now
    const expired = expires && Date.parse(expires) <= now
    const active = latest?.status === "IN_PROGRESS" && !expired
    const reason = closed
        ? "closed"
        : before
          ? "early"
          : !row.items_count
            ? "empty"
            : !active && max != null && attempts.length >= max
              ? "limit"
              : ""
    const action = active ? "resume" : attempts.length ? "again" : "start"
    const facts = [
        [ClipboardList, t("attempt.blocks"), row.items_count],
        [Repeat2, t("practice.attempts"), attempts.length + " / " + (max ?? "∞")],
        [
            Timer,
            t("practice.timer"),
            row.attempt_duration_min
                ? row.attempt_duration_min + " " + t("practice.min")
                : t("practice.unlimited"),
        ],
        [
            CalendarClock,
            t(before ? "practice.start" : "attempt.deadline"),
            before
                ? date(row.start_time!, i18n.language)
                : row.access_end_time
                  ? date(row.access_end_time, i18n.language)
                  : t("practice.noDeadline"),
        ],
    ] as const
    async function start() {
        if (busy) return
        setBusy(true)
        setError(false)
        try {
            if (!active) await practiceApi.start(id)
            navigate("?attempt=current", { state })
        } catch {
            setError(true)
            history.reload()
            preview.reload()
        } finally {
            setBusy(false)
        }
    }
    return (
        <>
            <PageHeader
                title={<span className="flex flex-wrap items-center gap-2.5"><span className="[overflow-wrap:anywhere]">{row.title}</span><PracticeSubject id={row.subject_id} /></span>}
                documentTitle={row.title}
                description={row.description}
                breadcrumbs={[
                    { label: t("practice.practices"), to: library },
                    { label: row.title },
                ]}
            />
            <section className="overflow-hidden rounded-xl border bg-card">
                <dl className="grid grid-cols-2 gap-5 p-5 sm:p-6 lg:grid-cols-4">
                    {facts.map(([Icon, label, value]) => (
                        <div key={label}>
                            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Icon className="size-4 shrink-0" />
                                {label}
                            </dt>
                            <dd className="mt-2 text-base font-semibold tabular-nums">{value}</dd>
                        </div>
                    ))}
                </dl>
                <div className="flex flex-col gap-4 border-t bg-surface-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="space-y-1">
                        <p className="font-semibold">
                            {reason
                                ? t("attempt." + reason)
                                : t("attempt.number", {
                                      n: active ? latest.attempt_number : (latest?.attempt_number ?? 0) + 1,
                                  })}
                        </p>
                        <p className="text-sm text-muted-foreground">
                            {reason
                                ? t("attempt." + reason + "Hint")
                                : active && expires
                                  ? t("attempt.finishBy", { date: date(expires, i18n.language) })
                                  : t(
                                        !active && row.attempt_duration_min
                                            ? "attempt.clockHint"
                                            : "attempt.autoHint",
                                    )}
                        </p>
                    </div>
                    {!reason && (
                        <Button size="lg" disabled={busy} onClick={start}>
                            {active ? <Play /> : <ArrowRight />}
                            {t("attempt." + action)}
                        </Button>
                    )}
                </div>
            </section>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {t("attempt.startFail")}
                </p>
            )}
            {!!attempts.length && (
                <section>
                    <h2 className="mb-3 flex items-center gap-2 font-semibold">
                        <History className="size-4 text-muted-foreground" />
                        {t("attempt.history")}
                    </h2>
                    <ul className="divide-y rounded-xl border">
                        {attempts.map((item) => {
                            const open = item.status === "IN_PROGRESS"
                            const timedOut = open && (closed || expired)
                            return (
                                <li key={item.id}>
                                    <Link
                                        className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-4 hover:bg-surface-2 sm:gap-5 sm:px-5"
                                        state={state}
                                        to={"?attempt=" + (open && !timedOut ? "current" : item.id)}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold">
                                                {t("attempt.number", { n: item.attempt_number })}
                                            </p>
                                            <span className="text-[13px] text-muted-foreground">
                                                {date(item.submitted_at ?? item.started_at, i18n.language)}
                                            </span>
                                        </div>
                                        {item.score != null && (
                                            <span className="text-sm font-medium">
                                                {t("practice.points", { count: item.score })}
                                            </span>
                                        )}
                                        <PracticeStatus status={timedOut ? "expired" : item.status} />
                                        <ChevronRight className="size-4 text-muted-foreground" />
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </section>
            )}
        </>
    )
}

function Result({ id, attempt }: { id: number; attempt: number }) {
    const { t, i18n } = useTranslation()
    const {
        data: result,
        stale,
        loading,
        failed,
        reload,
    } = usePractice<Session | Attempt>("/" + id + "/attempt/" + attempt + "/result", pendingResult)
    const { state } = useLocation()
    const practice = result && "attempt" in result ? result.practice : null
    const data = result && "attempt" in result ? result.attempt : result
    const preview = useStudentPreview(id, !!data && !practice)
    const library = useLibraryReturn()
    const userId = useAppSelector(getUserFullData)?.user.userID
    const title = practice?.title ?? preview.row?.title
    const back = (
        <Link
            className="inline-flex items-center gap-2 text-sm text-accent-foreground"
            to={getRoutePracticeDetail(id)}
            state={state}
            replace
        >
            <ArrowLeft className="size-4" />
            {t("attempt.overview")}
        </Link>
    )
    if (loading) return <ListSkeleton />
    if (failed || !data)
        return (
            <>
                {back}
                <ErrorState onRetry={reload} />
            </>
        )
    const prompts = practice ? practice.practice_items : userId ? recentQuestions(userId, id, data) : null
    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { label: t("practice.practices"), to: library },
                    { label: title ?? t("attempt.overview"), to: getRoutePracticeDetail(id) },
                    { label: t("attempt.number", { n: data.attempt_number }) },
                ]}
                title={title ?? t("attempt.number", { n: data.attempt_number })}
                description={
                    data.submitted_at && t("attempt.sent", { date: date(data.submitted_at, i18n.language) })
                }
                actions={data.status === "RETURNED" ? <PracticeStatus status={data.status} /> : undefined}
            />
            {(data.status === "CHECKED" || data.status === "SUBMITTED") && (
                <section
                    className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 sm:px-5"
                    role="status"
                    aria-live="polite"
                >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                        {data.status === "CHECKED" ? (
                            <span className="rounded-full bg-emerald-500/10 p-2 text-emerald-700 dark:text-emerald-300">
                                <CircleCheck className="size-5" />
                            </span>
                        ) : (
                            <span className="rounded-full bg-amber-500/10 p-2 text-amber-700 dark:text-amber-300">
                                <Clock3 className="size-5" />
                            </span>
                        )}
                        <div className="space-y-1">
                            <h2 className="font-semibold">
                                {t(data.status === "CHECKED" ? "grading.done" : "grading.submitted")}
                            </h2>
                            {state?.timedOut && (
                                <p className="text-sm text-muted-foreground">{t("grading.timeout")}</p>
                            )}
                            {data.status === "SUBMITTED" && (
                                <p className="text-sm text-muted-foreground">
                                    {t(
                                        stale
                                            ? "grading.offline"
                                            : prompts?.some(
                                                    (item) =>
                                                        item.grading_type === "MANUAL" &&
                                                        data.answers?.some(
                                                            (a) => a.practice_item_id === item.id,
                                                        ),
                                                )
                                              ? "grading.manual"
                                              : "grading.pending",
                                    )}
                                </p>
                            )}
                            {data.status === "CHECKED" && data.score == null && (
                                <p className="text-sm text-muted-foreground">{t("grading.hidden")}</p>
                            )}
                        </div>
                    </div>
                    {data.status === "CHECKED" && data.score != null && (
                        <div className="flex flex-col gap-0.5 sm:items-end">
                            <span className="text-xs text-muted-foreground">{t("grading.points")}</span>
                            <strong className="text-xl tabular-nums">
                                {t("practice.points", { count: data.score })}
                            </strong>
                        </div>
                    )}
                </section>
            )}
            <AttemptReview
                attempt={data}
                prompts={prompts}
                showKeys={data.status === "CHECKED" && practice?.practice_settings?.show_answers}
            />
        </>
    )
}
