import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router-dom"
import {
    addDays,
    addMonths,
    addWeeks,
    endOfWeek,
    format,
    isValid,
    parseISO,
    setHours,
    startOfDay,
    startOfMonth,
    startOfWeek,
} from "date-fns"
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, LayoutList, Plus, Square } from "lucide-react"
import { getLessonPhase, isLessonActive, type LessonData } from "@/entities/lesson"
import { useCanEdit } from "@/entities/user"
import { useGroups, useLessons, useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { useMediaQuery } from "@/shared/lib/useMediaQuery"
import { Button } from "@/shared/ui/button"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { SegmentedControl } from "@/shared/ui/SegmentedControl"
import { EmptyState, ErrorState, Skeleton } from "@/shared/ui/States"
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/Dialog"
import { CreateLessonModal } from "@/widgets/createLessonModal"
import { EditLessonModal } from "@/widgets/editLessonModal"
import { MonthGrid, TimeGrid, type CalendarLesson } from "@/widgets/calendars"
import { LessonPreview } from "./LessonPreview"
import { LessonsList } from "@/widgets/lessonsList"

type View = "day" | "week" | "month" | "list"
type StatusFilter = "upcoming" | "all" | "completed" | "cancelled"

const VIEW_KEY = "schedule-view"

function defaultView(): View {
    try {
        const saved = window.localStorage.getItem(VIEW_KEY)
        if (saved === "day" || saved === "week" || saved === "month" || saved === "list") return saved
    } catch {
        // ignore
    }
    return window.matchMedia?.("(max-width: 767px)").matches ? "day" : "week"
}

export default function SchedulePage() {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const canEdit = useCanEdit()
    const [params, setParams] = useSearchParams()
    const { lessons, isInitialLoading, hasError, reload } = useLessons()
    const { groups } = useGroups()
    const describe = useLessonTitles()
    const isNarrow = useMediaQuery("(max-width: 1023px)")

    const view = (params.get("view") as View | null) ?? defaultView()
    const parsedDate = params.get("date") ? parseISO(params.get("date")!) : new Date()
    const anchor = isValid(parsedDate) ? parsedDate : new Date()
    const groupFilter = params.get("group") ?? ""
    const status = (params.get("status") as StatusFilter | null) ?? "upcoming"

    const [selectedId, setSelectedId] = useState<number | null>(null)
    const [createAt, setCreateAt] = useState<Date | null>(null)
    const [createOpen, setCreateOpen] = useState(false)
    const [createKey, setCreateKey] = useState(0)
    const [editing, setEditing] = useState<LessonData | null>(null)

    const update = (patch: Record<string, string | null>) => {
        const next = new URLSearchParams(params)
        Object.entries(patch).forEach(([key, value]) => {
            if (value === null || value === "") next.delete(key)
            else next.set(key, value)
        })
        setParams(next, { replace: true })
    }

    const setView = (next: View) => {
        try {
            window.localStorage.setItem(VIEW_KEY, next)
        } catch {
            // ignore
        }
        update({ view: next })
    }

    const goTo = (date: Date) => update({ date: format(date, "yyyy-MM-dd") })
    const shift = (direction: 1 | -1) => {
        if (view === "day") goTo(addDays(anchor, direction))
        else if (view === "month") goTo(addMonths(anchor, direction))
        else goTo(addWeeks(anchor, direction))
    }

    const filtered = useMemo(() => {
        return [...lessons]
            .filter((lesson) => {
                if (groupFilter && String(describe(lesson).group?.id ?? "") !== groupFilter) return false
                if (status === "upcoming") return isLessonActive(lesson)
                if (status === "completed") return lesson.status === "COMPLETED"
                if (status === "cancelled") return lesson.status === "CANCELLED"
                return true
            })
            .sort((a, b) => a.startTime.localeCompare(b.startTime))
    }, [describe, groupFilter, lessons, status])

    const calendarItems: CalendarLesson[] = filtered.map((lesson) => ({
        lesson,
        title: describe(lesson).title,
        phase: getLessonPhase(lesson),
    }))

    const weekStart = startOfWeek(anchor, { weekStartsOn: 1 })
    const days = view === "day" ? [startOfDay(anchor)] : Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))

    const rangeLabel = view === "day"
        ? format(anchor, "EEEE, d MMMM", { locale })
        : view === "month"
            ? format(anchor, "LLLL yyyy", { locale })
            : `${format(weekStart, "d MMM", { locale })} – ${format(endOfWeek(anchor, { weekStartsOn: 1 }), "d MMM yyyy", { locale })}`

    const selected = lessons.find((lesson) => lesson.id === selectedId) ?? null

    const openCreate = (date?: Date) => {
        setCreateAt(date ?? null)
        setCreateKey((key) => key + 1)
        setCreateOpen(true)
    }

    const hasFilters = Boolean(groupFilter) || status !== "upcoming"

    return (
        <PageContainer className="max-w-[1600px]">
            <PageHeader
                title={t("schedule.title")}
                description={canEdit ? t("schedule.tutorSubtitle") : t("schedule.studentSubtitle")}
                actions={canEdit ? (
                    <Button onClick={() => openCreate()}>
                        <Plus className="size-4" />
                        {t("lessons.create")}
                    </Button>
                ) : undefined}
            />

            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                <SegmentedControl<View>
                    ariaLabel={t("schedule.layoutMode")}
                    value={view}
                    onChange={setView}
                    options={[
                        { value: "day", label: t("v2.schedule.day"), icon: Square },
                        { value: "week", label: t("schedule.week"), icon: CalendarRange },
                        { value: "month", label: t("schedule.month"), icon: CalendarDays },
                        { value: "list", label: t("schedule.layoutList"), icon: LayoutList },
                    ]}
                    className="self-start overflow-x-auto"
                />
                {view !== "list" && (
                    <div className="flex items-center gap-1.5">
                        <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label={t("v2.schedule.prev")}>
                            <ChevronLeft className="size-4" />
                        </Button>
                        <Button variant="outline" onClick={() => goTo(new Date())}>{t("v2.schedule.today")}</Button>
                        <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label={t("v2.schedule.next")}>
                            <ChevronRight className="size-4" />
                        </Button>
                        <span className="ml-2 text-sm font-semibold first-letter:uppercase" aria-live="polite">{rangeLabel}</span>
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
                    <NativeSelect
                        aria-label={t("common.group")}
                        containerClassName="w-auto"
                        className="h-9 min-w-40"
                        value={groupFilter}
                        onChange={(event) => update({ group: event.target.value })}
                    >
                        <option value="">{t("v2.schedule.allGroups")}</option>
                        {groups.map((group) => (
                            <option key={group.id} value={group.id}>{group.title}</option>
                        ))}
                    </NativeSelect>
                    <NativeSelect
                        aria-label={t("common.status")}
                        containerClassName="w-auto"
                        className="h-9 min-w-40"
                        value={status}
                        onChange={(event) => update({ status: event.target.value === "upcoming" ? null : event.target.value })}
                    >
                        <option value="upcoming">{t("v2.schedule.statusUpcoming")}</option>
                        <option value="all">{t("v2.schedule.statusAll")}</option>
                        <option value="completed">{t("v2.schedule.statusCompleted")}</option>
                        <option value="cancelled">{t("v2.schedule.statusCancelled")}</option>
                    </NativeSelect>
                    {hasFilters && (
                        <Button variant="ghost" onClick={() => update({ group: null, status: null })}>
                            {t("v2.schedule.resetFilters")}
                        </Button>
                    )}
                </div>
            </div>

            {hasError ? (
                <ErrorState onRetry={reload} />
            ) : isInitialLoading ? (
                <Skeleton className="h-[520px] w-full rounded-xl" />
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] [&>*]:min-w-0">
                    <div className="min-w-0">
                        {view === "list" ? (
                            filtered.length === 0 ? (
                                <EmptyState
                                    title={hasFilters ? t("v2.schedule.nothingFound") : t("lessons.empty")}
                                    description={hasFilters ? t("v2.schedule.nothingFoundHint") : undefined}
                                    action={hasFilters
                                        ? <Button variant="outline" onClick={() => update({ group: null, status: null })}>{t("v2.schedule.resetFilters")}</Button>
                                        : canEdit ? <Button onClick={() => openCreate()}>{t("lessons.create")}</Button> : undefined}
                                />
                            ) : (
                                <LessonsList lessons={filtered} describe={describe} />
                            )
                        ) : view === "month" ? (
                            <MonthGrid
                                month={startOfMonth(anchor)}
                                items={calendarItems}
                                onSelect={setSelectedId}
                                onDayClick={(day) => update({ view: "day", date: format(day, "yyyy-MM-dd") })}
                            />
                        ) : (
                            <TimeGrid
                                days={days}
                                items={calendarItems}
                                selectedId={selectedId}
                                onSelect={setSelectedId}
                                onCreateAt={canEdit ? (day, hour) => openCreate(setHours(startOfDay(day), hour)) : undefined}
                                onDayClick={view === "week" ? (day) => update({ view: "day", date: format(day, "yyyy-MM-dd") }) : undefined}
                            />
                        )}
                    </div>

                    <div className="hidden lg:block">
                        {selected ? (
                            <div className="sticky top-4">
                                <LessonPreview
                                    lesson={selected}
                                    info={describe(selected)}
                                    canEdit={canEdit}
                                    onEdit={setEditing}
                                    onClose={() => setSelectedId(null)}
                                />
                            </div>
                        ) : view !== "list" ? (
                            <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                                {canEdit ? t("v2.schedule.hintTutor") : t("v2.schedule.hintStudent")}
                            </div>
                        ) : null}
                    </div>
                </div>
            )}

            {/* On small screens the selected lesson opens as a dialog */}
            <Dialog open={Boolean(selected) && isNarrow} onOpenChange={(open) => { if (!open) setSelectedId(null) }}>
                <DialogContent className="p-0 sm:max-w-md" showCloseButton={false}>
                    <DialogTitle className="sr-only">{selected ? describe(selected).title : ""}</DialogTitle>
                    {selected && (
                        <LessonPreview
                            lesson={selected}
                            info={describe(selected)}
                            canEdit={canEdit}
                            onEdit={(lesson) => {
                                setSelectedId(null)
                                setEditing(lesson)
                            }}
                            onClose={() => setSelectedId(null)}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {canEdit && (
                <>
                    <CreateLessonModal key={createKey} isOpen={createOpen} setIsOpen={setCreateOpen} defaultStartTime={createAt} />
                    <EditLessonModal isOpen={editing !== null} setIsOpen={(open) => { if (!open) setEditing(null) }} lesson={editing} />
                </>
            )}
        </PageContainer>
    )
}
