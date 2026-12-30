import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { getAllGroups } from "@/entities/group"
import { loadStudents } from "@/entities/practice/access"
import type { PendingAttempt } from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import type { UserShortInfo } from "@/entities/user"
import { PersonAvatar } from "@/shared/ui/ds"
import { ErrorState, ListSkeleton } from "@/shared/ui/States"

export function PendingReviews() {
    const { t } = useTranslation()
    const { data, loading, failed, reload } = usePractice<PendingAttempt[] | null>("/attempt/pending")
    return (
        <section aria-labelledby="pending-reviews">
            <header className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="pending-reviews" className="flex items-center gap-2 text-lg font-semibold">
                    {t("interface.home.tutor.forReview")}
                    {!loading && !failed && (
                        <span className="num rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                            {data?.length ?? 0}
                        </span>
                    )}
                </h2>
                <Link
                    to={getRoutePractice() + "?pending=1"}
                    className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                    {t("interface.home.tutor.seeAll")}
                </Link>
            </header>
            {loading ? (
                <ListSkeleton rows={3} className="mt-3" />
            ) : failed ? (
                <ErrorState onRetry={reload} className="mt-3" />
            ) : data?.length ? (
                <ReviewList attempts={data} />
            ) : (
                <p className="mt-4 text-sm text-muted-foreground">{t("tutorAttempts.emptyQueue")}</p>
            )}
        </section>
    )
}

function ReviewList({ attempts }: { attempts: PendingAttempt[] }) {
    const { t, i18n } = useTranslation()
    const groups = useAppSelector(getAllGroups)
    const loadingGroups = useAppSelector((state) => state.group.isLoading)
    const [students, setStudents] = useState<UserShortInfo[]>([])
    // The pending endpoint returns the oldest submissions first.
    const rows = useMemo(() => attempts.slice(0, 3), [attempts])
    const members = useMemo(() => {
        const people = new Map<number, UserShortInfo>()
        for (const group of groups ?? []) for (const user of group.users ?? []) people.set(user.id, user)
        return people
    }, [groups])

    useEffect(() => {
        if (loadingGroups) return
        const ids = rows.map((row) => row.student_id).filter((id) => !members.has(id))
        if (!ids.length) return
        const controller = new AbortController()
        loadStudents(controller.signal, ids)
            .then((people) => {
                if (!controller.signal.aborted) setStudents(people)
            })
            .catch(() => {
                // Keep the submission accessible by student ID if the directory is offline.
            })
        return () => controller.abort()
    }, [rows, members, loadingGroups])

    return (
        <ul className="mt-3 divide-y">
            {rows.map((entry) => {
                const id = entry.student_id
                const student = members.get(id) ?? students.find((user) => user.id === id)
                const name = student
                    ? [student.name, student.surname].filter(Boolean).join(" ")
                    : t("access.unknown", { id })
                return (
                    <li key={entry.practice_attempt_id}>
                        <Link
                            to={
                                getRoutePracticeDetail(entry.practice_id) +
                                "?pending=1&attempt=" +
                                entry.practice_attempt_id
                            }
                            className="group flex items-center gap-3 rounded-lg py-3 hover:bg-surface-2"
                        >
                            <PersonAvatar name={name} id={id} size="md" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-medium group-hover:text-primary">{name}</p>
                                <p className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                                    {entry.practice_title}
                                </p>
                                {entry.submitted_at && (
                                    <time
                                        dateTime={entry.submitted_at}
                                        className="num mt-0.5 block text-xs text-muted-foreground"
                                    >
                                        {new Date(entry.submitted_at).toLocaleString(i18n.language, {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </time>
                                )}
                            </div>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}
