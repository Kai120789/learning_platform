import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import {
    ArrowLeft,
    ArrowRight,
    CalendarClock,
    CheckCircle2,
    ChevronRight,
    ClipboardList,
    History,
    MessageSquareText,
    Info,
    Paperclip,
    Play,
    Repeat2,
    Timer,
} from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import {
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
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { recentQuestions, orderQuestions } from "@/entities/practice/attemptQuestions"
import { initialAnswers } from "@/entities/practice/useAnswers"
import { PracticeStatus } from "./PracticeStatus"
import { AttemptLayout } from "./AttemptLayout"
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
                title={t("interface.practice.notFound")}
                action={<Link to={getRoutePractice()}>{t("practice.back")}</Link>}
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
                    { label: t("practice.practices"), to: getRoutePractice() },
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

function AnswerText({ answer }: { answer: Answer }) {
    const { t } = useTranslation()
    const filled = "rounded-lg border border-primary/30 bg-accent px-3 py-2 text-accent-foreground"
    if (answer.pairs?.length)
        return (
            <ul className="space-y-2">
                {answer.pairs.map(([a, b], i) => (
                    <li key={i} className="grid grid-cols-2 gap-2">
                        <span className="rounded-lg bg-muted px-3 py-2">{a}</span>
                        <span className={filled}>{b || "…"}</span>
                    </li>
                ))}
            </ul>
        )
    const parts = answer.gaps ?? answer.order ?? answer.labels
    if (parts?.length)
        return (
            <ol className="space-y-2">
                {parts.map((x, i) => (
                    <li key={i} className={filled + " flex items-center gap-2"}>
                        {answer.labels ? <CheckCircle2 className="size-4 shrink-0" /> : <span>{i + 1}.</span>}
                        <span>{x || "…"}</span>
                    </li>
                ))}
            </ol>
        )
    if (String(answer.value ?? "").trim()) return <div className={filled}>{String(answer.value)}</div>
    return answer.filenames?.length ? null : <span className="text-muted-foreground">{t("attempt.skipped")}</span>
}

function Result({ id, attempt }: { id: number; attempt: number }) {
    const { t, i18n } = useTranslation()
    const {
        data: result,
        loading,
        failed,
        reload,
    } = usePractice<Session | Attempt>("/" + id + "/attempt/" + attempt + "/result")
    const practice = result && "attempt" in result ? result.practice : null
    const data = result && "attempt" in result ? result.attempt : result
    const preview = usePractice<Preview[]>(data && !practice ? "/student" : null)
    const userId = useAppSelector(getUserFullData)?.user.userID
    const title = practice?.title ?? preview.data?.find((row) => row.practice_id === id)?.title
    const back = (
        <Link
            className="inline-flex items-center gap-2 text-sm text-accent-foreground"
            to={getRoutePracticeDetail(id)}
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
    const items = orderQuestions(prompts, data)
    const entries = new Map(data.answers?.map((row) => [row.practice_item_id, row]))
    return (
        <>
            <PageHeader
                breadcrumbs={[
                    { label: t("practice.practices"), to: getRoutePractice() },
                    { label: title ?? t("attempt.overview"), to: getRoutePracticeDetail(id) },
                    { label: t("attempt.number", { n: data.attempt_number }) },
                ]}
                title={title ?? t("attempt.number", { n: data.attempt_number })}
                description={
                    data.submitted_at && t("attempt.sent", { date: date(data.submitted_at, i18n.language) })
                }
                actions={
                    <>
                        <PracticeStatus status={data.status} />
                        {data.score != null && <strong>{t("practice.points", { count: data.score })}</strong>}
                    </>
                }
            />
            {data.comment && <ReviewComment text={data.comment} />}
            {items ? (
                <AttemptLayout
                    items={items}
                    answers={initialAnswers(data)}
                    review={data}
                    renderExtra={(item) => (
                        <Feedback entry={entries.get(item.id)} audio={item.type === "AUDIO_ANSWER"} />
                    )}
                />
            ) : (
                <SavedAnswers attempt={data} />
            )}
        </>
    )
}

type Entry = NonNullable<Attempt["answers"]>[number]

function ReviewComment({ text }: { text: string }) {
    const { t } = useTranslation()
    return (
        <div className="space-y-1.5 rounded-lg bg-surface-2 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium">
                <MessageSquareText className="size-4 text-muted-foreground" />
                {t("attempt.teacherComment")}
            </p>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>
        </div>
    )
}

function Feedback({ entry, audio }: { entry?: Entry; audio?: boolean }) {
    const { t } = useTranslation()
    if (!entry) return null
    return (
        <>
            {entry.practice_attempt_answer_medias?.map((file, i) => {
                const url = getMediaObjectUrl(file.media_object_id) ?? undefined
                const name = entry.answer?.filenames?.[i] || t("practice.file") + " " + (i + 1)
                return (
                    <div key={file.media_object_id} className="space-y-2 text-sm [overflow-wrap:anywhere]">
                        {audio && url && (
                            <audio
                                controls
                                preload="metadata"
                                src={url}
                                aria-label={name}
                                className="max-w-full"
                            />
                        )}
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-accent-foreground hover:underline"
                        >
                            <Paperclip className="size-4 shrink-0" />
                            {name}
                        </a>
                    </div>
                )
            })}
            {entry.review_comment && <ReviewComment text={entry.review_comment} />}
        </>
    )
}

function SavedAnswers({ attempt }: { attempt: Attempt }) {
    const { t } = useTranslation()
    const positions = new Map(attempt.questions_order?.map((id, i) => [id, i + 1]))
    const rows = [...(attempt.answers ?? [])].sort(
        (a, b) =>
            (positions.get(a.practice_item_id) ?? Infinity) - (positions.get(b.practice_item_id) ?? Infinity),
    )
    if (!rows.length) return <EmptyState compact title={t("attempt.noAnswers")} />
    return (
        <section className="space-y-4">
            <h2 className="font-semibold">{t("attempt.yourAnswers")}</h2>
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" />
                {t("attempt.onlyAnswers")}
            </p>
            <ol className="space-y-4">
                {rows.map((entry, i) => (
                    <li
                        key={entry.practice_item_id}
                        className="space-y-3 rounded-xl border p-4 text-sm [overflow-wrap:anywhere] sm:p-5"
                    >
                        <div className="flex justify-between gap-2 font-medium">
                            <span>
                                {positions.has(entry.practice_item_id)
                                    ? t("attempt.task", { n: positions.get(entry.practice_item_id) })
                                    : t("attempt.answerNumber", { n: i + 1 })}
                            </span>
                            {entry.score != null && <span>{t("practice.points", { count: entry.score })}</span>}
                        </div>
                        {entry.answer && (
                            <div className="whitespace-pre-wrap">
                                <AnswerText answer={entry.answer} />
                            </div>
                        )}
                        <Feedback entry={entry} />
                    </li>
                ))}
            </ol>
        </section>
    )
}
