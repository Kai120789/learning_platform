import { useEffect, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { ArrowLeft, ChevronRight, ClipboardCheck, History, RefreshCw, Search, X } from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { getAllGroups, type GroupData } from "@/entities/group"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUsersShortInfo } from "@/entities/user/api/getUsersShortInfo"
import type { UserShortInfo } from "@/entities/user"
import { Pagination } from "@/shared/ui/Pagination"
import { libraryQuery, useLibrary, useLibraryReturn } from "@/entities/practice/useLibrary"
import { PracticeSubject } from "./PracticeSubject"
import {
    practiceApi,
    type Attempt,
    type AttemptsPage,
    type PendingAttempt,
    type Practice,
} from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { TutorReview } from "./TutorReview"
import { PracticeStatus } from "./PracticeStatus"

function useStudentName(id?: number | null, known?: UserShortInfo) {
    const { t } = useTranslation()
    const { state } = useLocation()
    const [person, setPerson] = useState<UserShortInfo>()
    const cached = known?.id === id ? known : state?.student?.id === id ? state?.student : undefined
    useEffect(() => {
        if (!id || cached) return
        let active = true
        getUsersShortInfo([id])
            .then(([student]) => {
                if (active) setPerson(student)
            })
            .catch(() => undefined)
        return () => {
            active = false
        }
    }, [id, cached])
    const student = cached ?? (person?.id === id ? person : undefined)
    return student ? displayName(student) : id ? t("access.unknown", { id }) : t("tutorAttempts.unknown")
}

function displayName(student: UserShortInfo) {
    return [student.name, student.surname].filter(Boolean).join(" ")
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
    person?: UserShortInfo
    subjectId?: number | null
    student: string
    status: Attempt["status"]
    time: string | null
    score?: number | null
}

type FeedProps = {
    tabs?: ReactNode
    studentFilter?: ReactNode
    groups?: GroupData[]
    library: ReturnType<typeof useLibrary>
    count?: number
    rows: Row[]
    loading: boolean
    failed?: boolean
    reload: () => void
}

function AttemptFeed({
    library,
    count,
    groups,
    tabs,
    studentFilter,
    rows,
    loading,
    failed,
    reload,
}: FeedProps) {
    const { t, i18n } = useTranslation()
    const { params, query, filter, clear, page, onPage, waiting } = library
    const location = useLocation()
    const queue = !!tabs
    const status = queue ? "" : (params.get("status") ?? "")
    const group = queue ? params.get("group") : null
    const filtered = !!(query || status || group || studentFilter)
    const label = t(queue ? "tutorAttempts.searchQueue" : "tutorAttempts.search")
    return (
        <>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                {tabs ?? (
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                            {t("practice.attempts")}
                            {!loading && !waiting && !failed && (
                                <span className="num rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                                    {count ?? 0}
                                </span>
                            )}
                        </h2>
                        {studentFilter}
                    </div>
                )}
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <div className="relative min-w-0 flex-1 xl:w-64 xl:flex-auto">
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
            {loading || waiting ? (
                <ListSkeleton />
            ) : failed ? (
                <ErrorState onRetry={reload} />
            ) : !rows.length ? (
                <EmptyState
                    icon={queue ? <ClipboardCheck /> : <History />}
                    title={t(
                        filtered
                            ? "practice.noResults"
                            : queue
                              ? "tutorAttempts.emptyQueue"
                              : "tutorAttempts.empty",
                    )}
                    action={
                        filtered ? (
                            <Button variant="outline" onClick={clear}>
                                {t("tutorAttempts.clear")}
                            </Button>
                        ) : undefined
                    }
                />
            ) : (
                <ul className="divide-y rounded-xl border bg-card">
                    {rows.map((row) => {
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
                                    state={{ library: location.state?.library, student: row.person }}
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
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <p className="line-clamp-2 font-semibold [overflow-wrap:anywhere] group-hover:text-accent-foreground">
                                                    {row.practiceTitle || row.student}
                                                </p>
                                                <PracticeSubject id={row.subjectId} />
                                            </div>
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
            <Pagination page={page} count={count} onPage={onPage} disabled={loading} />
        </>
    )
}

export function PendingAttempts({
    tabs,
    queue,
    library,
}: {
    tabs: ReactNode
    queue: ReturnType<typeof usePractice<AttemptsPage<PendingAttempt>>>
    library: ReturnType<typeof useLibrary>
}) {
    const { t } = useTranslation()
    const groups = useAppSelector(getAllGroups)
    const rows = (queue.data?.attempts ?? []).map(
        (entry): Row => ({
            practiceId: entry.practice_id,
            practiceTitle: entry.practice_title,
            attemptId: entry.practice_attempt_id,
            number: entry.attempt_number,
            subjectId: entry.subject_id,
            person: entry.student,
            student: entry.student
                ? displayName(entry.student)
                : entry.student_id
                  ? t("access.unknown", { id: entry.student_id })
                  : t("tutorAttempts.unknown"),
            time: entry.submitted_at,
            status: "SUBMITTED",
        }),
    )
    return (
        <AttemptFeed
            library={library}
            count={queue.data?.count}
            groups={groups ?? []}
            tabs={tabs}
            rows={rows}
            {...queue}
        />
    )
}

export function TutorAttempts({ id }: { id: number }) {
    const { t, i18n } = useTranslation()
    const library = useLibrary()
    const { params } = library
    const returnTo = useLibraryReturn()
    const attempt = Number(params.get("attempt"))
    const student = Number(params.get("student"))
    const pending = params.has("pending")
    const navigate = useNavigate()
    const practice = usePractice<Practice>("/" + id)
    const path = "/" + id + "/attempt"
    const list = usePractice<AttemptsPage<Attempt>>(
        attempt || library.waiting ? null : path + libraryQuery(params, "history"),
    )
    const detail = usePractice<Attempt>(attempt ? path + "/" + attempt : null)
    const name = useStudentName(
        attempt ? detail.data?.student_id : student,
        attempt ? detail.data?.student : list.data?.attempts?.[0]?.student,
    )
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
        { label: t("practice.practices"), to: returnTo },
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
                    title={name}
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
                            const queue = await practiceApi
                                .read<
                                    AttemptsPage<PendingAttempt>
                                >("/attempt/pending" + libraryQuery(params, "queue"), new AbortController().signal)
                                .catch(() => null)
                            const next = queue?.attempts?.find(
                                (entry) => entry.practice_attempt_id !== attempt,
                            )
                            if (next) {
                                const query = new URLSearchParams(params)
                                query.set("attempt", String(next.practice_attempt_id))
                                navigate(getRoutePracticeDetail(next.practice_id) + "?" + query, {
                                    replace: true,
                                    state: { student: next.student },
                                })
                                return
                            }
                            if (queue && !queue.attempts?.length) {
                                navigate(back, { replace: true })
                                return
                            }
                        }
                        detail.reload()
                    }}
                />
            </>
        )
    }
    const rows = (list.data?.attempts ?? []).map(
        (entry): Row => ({
            practiceId: id,
            attemptId: entry.id,
            number: entry.attempt_number,
            person: entry.student,
            student: entry.student
                ? displayName(entry.student)
                : entry.student_id
                  ? t("access.unknown", { id: entry.student_id })
                  : t("tutorAttempts.unknown"),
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
                library={library}
                count={list.data?.count}
                {...list}
                studentFilter={
                    !!student && (
                        <Button
                            variant="secondary"
                            size="sm"
                            className="max-w-full"
                            aria-label={t("tutorAttempts.removeStudent", { name })}
                            onClick={() => library.filter("student", "")}
                        >
                            <span className="truncate">{name}</span> <X />
                        </Button>
                    )
                }
            />
        </>
    )
}
