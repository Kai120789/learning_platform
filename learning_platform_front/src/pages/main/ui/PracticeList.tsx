import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { ClipboardCheck } from "lucide-react"
import { getRoutePracticeDetail } from "@/app/router/routePaths"
import type { Practice, Preview } from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { ErrorState, ListSkeleton } from "@/shared/ui/States"

export function PracticeList({ mode }: { mode: "student" | "tutor" }) {
    const { t, i18n } = useTranslation()
    const { data, loading, failed, reload } = usePractice<(Practice | Preview)[]>("/" + mode)
    if (loading) return <ListSkeleton rows={2} />
    if (failed) return <ErrorState onRetry={reload} />
    if (!data?.length) return <p className="mt-4 text-sm text-muted-foreground">{t("practice.empty")}</p>
    return (
        <ul className="mt-3 divide-y">
            {data.slice(0, 3).map((item) => {
                const student = "practice_id" in item
                const id = student ? item.practice_id : item.id
                const end = student ? item.access_end_time : item.end_time
                return (
                    <li key={id}>
                        <Link className="group flex items-center gap-3 py-3" to={getRoutePracticeDetail(id)}>
                            <span className="rounded-lg border p-2 text-primary">
                                <ClipboardCheck className="size-4" />
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-sm font-medium group-hover:text-primary">
                                    {item.title}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    {end
                                        ? t("practice.until") +
                                          " " +
                                          new Date(end).toLocaleDateString(i18n.language)
                                        : t("practice.noDeadline")}
                                </span>
                            </span>
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}
