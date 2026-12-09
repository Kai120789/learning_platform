import { subjectLabel } from "@/entities/subject/lib/subjectLabel"
import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { SegmentedControl } from "@/shared/ui/SegmentedControl"
import { CardGridSkeleton, EmptyState } from "@/shared/ui/States"
import { useTranslation } from "react-i18next"
import { LayoutGrid, List } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import {
    getTutorIsLoading,
    getTutorList,
    getTutorListCount,
    getTutors,
} from "@/entities/tutor"
import { getSubjects } from "@/entities/subject"
import { Button } from "@/shared/ui/button"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { TutorGridCard } from "./TutorGridCard"
import { TutorListRow } from "./TutorListRow"

const PAGE_LIMIT = 12
const VIEW_MODE_KEY = "tutors-view-mode"

type TutorsViewMode = "grid" | "list"

function readStoredViewMode(): TutorsViewMode {
    try {
        return window.localStorage.getItem(VIEW_MODE_KEY) === "list" ? "list" : "grid"
    } catch {
        return "grid"
    }
}

export function TutorsCatalog() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const tutors = useAppSelector(getTutorList)
    const tutorsCount = useAppSelector(getTutorListCount)
    const isLoading = useAppSelector(getTutorIsLoading)
    const subjects = useAppSelector(getSubjects)

    const [params, setParams] = useSearchParams()
    const subjectParam = Number(params.get("subject"))
    const subjectId = Number.isFinite(subjectParam) && subjectParam > 0 ? subjectParam : undefined
    const setSubjectId = (value: number | undefined) => {
        const next = new URLSearchParams(params)
        if (value) next.set("subject", String(value))
        else next.delete("subject")
        setPage(1)
        setParams(next, { replace: true })
    }
    const [page, setPage] = useState(1)
    const [viewMode, setViewMode] = useState<TutorsViewMode>(() => readStoredViewMode())

    useEffect(() => {
        dispatch(getTutors({
            page: 1,
            limit: PAGE_LIMIT,
            subjectId,
        }))
    }, [dispatch, subjectId])

    const onViewModeChange = (mode: TutorsViewMode) => {
        setViewMode(mode)
        try {
            window.localStorage.setItem(VIEW_MODE_KEY, mode)
        } catch {
            // ignore
        }
    }

    const onLoadMore = () => {
        const nextPage = page + 1
        dispatch(getTutors({
            page: nextPage,
            limit: PAGE_LIMIT,
            subjectId,
            append: true,
        }))
        setPage(nextPage)
    }

    return (
        <div className="space-y-4">
            {tutorsCount > 0 && <p className="sr-only" aria-live="polite">{t("v2.tutors.found", { count: tutorsCount })}</p>}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <NativeSelect
                    aria-label={t("common.subject")}
                    containerClassName="sm:max-w-64"
                    value={subjectId ?? ""}
                    onChange={(event) => {
                        const value = event.target.value
                        setSubjectId(value ? Number(value) : undefined)
                    }}
                >
                    <option value="">{t("tutors.allSubjects")}</option>
                    {(subjects ?? []).map((subject) => (
                        <option key={subject.id} value={subject.id}>
                            {subjectLabel(subject)}
                        </option>
                    ))}
                </NativeSelect>
                <SegmentedControl<TutorsViewMode>
                    ariaLabel={t("v2.materials.view")}
                    value={viewMode}
                    onChange={onViewModeChange}
                    options={[
                        { value: "grid", label: t("tutors.viewGrid"), icon: LayoutGrid },
                        { value: "list", label: t("tutors.viewList"), icon: List },
                    ]}
                />
            </div>

            {isLoading && tutors.length === 0 ? (
                <CardGridSkeleton />
            ) : tutors.length === 0 ? (
                <EmptyState
                    title={subjectId ? t("v2.tutors.nothingFound") : t("tutors.empty")}
                    action={subjectId ? <Button variant="outline" onClick={() => setSubjectId(undefined)}>{t("v2.schedule.resetFilters")}</Button> : undefined}
                />
            ) : viewMode === "grid" ? (
                <div className="grid auto-rows-fr gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    {tutors.map((tutor) => (
                        <TutorGridCard key={tutor.id} tutor={tutor} />
                    ))}
                </div>
            ) : (
                <div className="space-y-2">
                    {tutors.map((tutor) => (
                        <TutorListRow key={tutor.id} tutor={tutor} />
                    ))}
                </div>
            )}

            {tutors.length < tutorsCount && (
                <div className="flex justify-center">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        onClick={onLoadMore}
                    >
                        {t("tutors.loadMore")}
                    </Button>
                </div>
            )}
        </div>
    )
}
