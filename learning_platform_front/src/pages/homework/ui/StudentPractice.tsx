import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
    ArrowLeft,
    ArrowRight,
    CalendarClock,
    ChevronRight,
    ClipboardList,
    History,
    Paperclip,
    Play,
    Repeat2,
    Timer,
} from "lucide-react"
import {
    detailLink,
    practiceApi,
    type Answer,
    type Attempt,
    type Preview,
    type Session,
} from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { StatusBadge } from "@/shared/ui/StatusBadge"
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
                <Link className="text-sm text-accent-foreground" to={detailLink(false, id)}>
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

function Overview({ id }: { id: number }) {
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const history = usePractice<Attempt[]>("/" + id + "/attempt/my")
    const preview = usePractice<Preview[]>("/student")
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [now, setNow] = useState(() => Date.now())
    const attempts = history.data ?? []
    const latest = attempts[0]
    const row = preview.data?.find((p) => p.practice_id === id)
    const expires = latest?.status === "IN_PROGRESS" ? latest.expires_at : null
    useEffect(() => {
        const next = [expires, row?.start_time, row?.access_end_time]
            .map((value) => (value ? Date.parse(value) : 0))
            .filter((time) => time > now)
        if (!next.length) return
        const timer = window.setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.min(...next) - now))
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
                title={t("interface.homework.assignmentNotFound")}
                action={<Link to="/homework">{t("practice.back")}</Link>}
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
        [ClipboardList, t("practice.items"), row.items_count],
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
            navigate("?attempt=current")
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
                title={row.title}
                description={row.description}
                breadcrumbs={[
                    { label: t("interface.navigation.assignments"), to: "/homework" },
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
                                        <StatusBadge
                                            tone={
                                                item.status === "CHECKED"
                                                    ? "ok"
                                                    : item.status === "RETURNED"
                                                      ? "warn"
                                                      : "info"
                                            }
                                        >
                                            {t(timedOut ? "attempt.expired" : "practice." + item.status)}
                                        </StatusBadge>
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

function AnswerText({ answer }: { answer: Answer }) {
    const { t } = useTranslation()
    if (answer.pairs)
        return (
            <ul>
                {answer.pairs.map(([a, b], i) => (
                    <li key={i}>
                        {a} — {b || "…"}
                    </li>
                ))}
            </ul>
        )
    const parts = answer.gaps ?? answer.order ?? answer.labels
    if (parts?.length === 1) return <>{parts[0] || "…"}</>
    if (parts?.length)
        return (
            <ol className="list-decimal pl-5">
                {parts.map((x, i) => (
                    <li key={i}>{x || "…"}</li>
                ))}
            </ol>
        )
    return (
        <>
            {answer.value == null || answer.value === ""
                ? answer.filenames?.length
                    ? null
                    : t("attempt.skipped")
                : String(answer.value)}
        </>
    )
}

function Result({ id, attempt }: { id: number; attempt: number }) {
    const { t, i18n } = useTranslation()
    const { data, loading, failed, reload } = usePractice<Attempt>("/" + id + "/attempt/" + attempt + "/result")
    const preview = usePractice<Preview[]>("/student")
    const title = preview.data?.find((row) => row.practice_id === id)?.title
    const back = (
        <Link
            className="inline-flex items-center gap-2 text-sm text-accent-foreground"
            to={detailLink(false, id)}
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
    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { label: t("interface.navigation.assignments"), to: "/homework" },
                    { label: title ?? t("attempt.overview"), to: detailLink(false, id) },
                    { label: t("attempt.number", { n: data.attempt_number }) },
                ]}
                title={title ?? t("attempt.number", { n: data.attempt_number })}
                description={
                    data.submitted_at && t("attempt.sent", { date: date(data.submitted_at, i18n.language) })
                }
                actions={
                    <>
                        <StatusBadge tone={data.status === "CHECKED" ? "ok" : "info"}>
                            {t("practice." + data.status)}
                        </StatusBadge>
                        {data.score != null && <strong>{t("practice.points", { count: data.score })}</strong>}
                    </>
                }
            />
            {data.comment && (
                <p className="whitespace-pre-wrap rounded-xl bg-accent p-4 text-sm [overflow-wrap:anywhere]">
                    {data.comment}
                </p>
            )}
            <section>
                <h2 className="mb-3 flex flex-wrap items-center justify-between gap-2 font-semibold">
                    {t("attempt.yourAnswers")}
                    <span className="font-normal">{back}</span>
                </h2>
                {!data.answers?.length ? (
                    <EmptyState compact title={t("attempt.noAnswers")} />
                ) : (
                    <ol className="divide-y rounded-xl border">
                        {data.answers.map((entry, i) => {
                            const n = (data.questions_order?.indexOf(entry.practice_item_id) ?? -1) + 1
                            return (
                                <li
                                    className="grid gap-2 px-4 py-4 text-sm [overflow-wrap:anywhere] sm:grid-cols-[9rem_minmax(0,1fr)] sm:px-5"
                                    key={entry.practice_item_id}
                                >
                                    <div className="flex flex-wrap content-start justify-between gap-2 font-semibold">
                                        <span>{t("attempt.task", { n: n || i + 1 })}</span>
                                        {entry.score != null && (
                                            <span>{t("practice.points", { count: entry.score })}</span>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <div className="whitespace-pre-wrap">
                                            <AnswerText answer={entry.answer ?? {}} />
                                        </div>
                                        {entry.practice_attempt_answer_medias?.map((file, j) => (
                                            <a
                                                key={file.media_object_id}
                                                href={getMediaObjectUrl(file.media_object_id) ?? undefined}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="flex items-center gap-2 text-accent-foreground hover:underline"
                                            >
                                                <Paperclip className="size-4" />
                                                {entry.answer?.filenames?.[j] ??
                                                    t("practice.file") + " " + (j + 1)}
                                            </a>
                                        ))}
                                        {entry.review_comment && (
                                            <p className="whitespace-pre-wrap rounded-lg bg-surface-2 p-3">
                                                {entry.review_comment}
                                            </p>
                                        )}
                                    </div>
                                </li>
                            )
                        })}
                    </ol>
                )}
            </section>
        </>
    )
}
