import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router-dom"
import {
    addDays,
    addMonths,
    addWeeks,
    endOfWeek,
    format,
    isSameMonth,
    isValid,
    parseISO,
    setHours,
    startOfDay,
    startOfMonth,
    startOfWeek,
} from "date-fns"
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight, LayoutList, Plus, RotateCcw, Square } from "lucide-react"
import { getLessonPhase, isLessonActive, type LessonData } from "@/entities/lesson"
import { useCanEdit } from "@/entities/user"
import { useGroups, useLessons, useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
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
    const weekEnd = endOfWeek(anchor, { weekStartsOn: 1 })
    const days = view === "day" ? [startOfDay(anchor)] : Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))

    const sameMonth = isSameMonth(weekStart, weekEnd)
    const weekPrefix = sameMonth
        ? `${format(weekStart, "d")}–`
        : `${format(weekStart, "d MMM", { locale })} – `
    const rangeLabel = view === "day"
        ? format(anchor, "EEEE, d MMMM", { locale })
        : view === "month"
            ? format(anchor, "LLLL yyyy", { locale })
            : weekPrefix + format(weekEnd, sameMonth ? "d MMMM yyyy" : "d MMM yyyy", { locale })
    const compactRangeLabel = view === "day"
        ? format(anchor, "EEEEEE, d MMM", { locale })
        : view === "week"
            ? weekPrefix + format(weekEnd, "d MMM", { locale })
            : rangeLabel

    const selected = lessons.find((lesson) => lesson.id === selectedId) ?? null

    const openCreate = (date?: Date) => {
        setCreateAt(date ?? null)
        setCreateKey((key) => key + 1)
        setCreateOpen(true)
    }

    const hasFilters = Boolean(groupFilter) || status !== "upcoming"

    return (
        <PageContainer className="@container max-w-[1600px]">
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

            <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-center @3xl:justify-between">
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
                    className="grid w-full grid-cols-4 @3xl:w-[23rem] [&_button]:justify-center [&_button]:px-0 @max-xs:[&_svg]:hidden"
                />
                <div className="flex min-w-0 items-center gap-2">
                    <NativeSelect
                        aria-label={t("common.group")}
                        title={groups.find((group) => String(group.id) === groupFilter)?.title}
                        containerClassName="flex-1 @3xl:w-44 @3xl:flex-none"
                        className="h-9 truncate text-sm"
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
                        containerClassName="flex-1 @3xl:w-40 @3xl:flex-none"
                        className="h-9 truncate text-sm"
                        value={status}
                        onChange={(event) => update({ status: event.target.value === "upcoming" ? null : event.target.value })}
                    >
                        <option value="upcoming">{t("v2.schedule.statusUpcoming")}</option>
                        <option value="all">{t("v2.schedule.statusAll")}</option>
                        <option value="completed">{t("v2.schedule.statusCompleted")}</option>
                        <option value="cancelled">{t("v2.schedule.statusCancelled")}</option>
                    </NativeSelect>
                    {hasFilters && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="@3xl:order-first"
                            title={t("v2.schedule.resetFilters")}
                            aria-label={t("v2.schedule.resetFilters")}
                            onClick={() => update({ group: null, status: null })}
                        >
                            <RotateCcw />
                        </Button>
                    )}
                </div>
            </div>

            {hasError ? (
                <ErrorState onRetry={reload} />
            ) : isInitialLoading ? (
                <Skeleton className="h-[520px] w-full rounded-xl" />
            ) : view === "list" ? (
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
            ) : (
                <section
                    className="overflow-hidden rounded-xl border bg-card"
                    aria-label={rangeLabel}
                    aria-description={t(canEdit ? "v2.schedule.hintTutor" : "v2.schedule.hintStudent")}
                >
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b p-2 @sm:p-3 @xl:px-5">
                        <div className="col-start-2 flex items-center gap-1 @max-xs:gap-0">
                            <Button variant="ghost" size="icon-sm" onClick={() => shift(-1)} aria-label={t("v2.schedule.prev")}>
                                <ChevronLeft />
                            </Button>
                            <h2
                                className="w-32 text-center font-display text-sm font-semibold first-letter:uppercase @max-xs:w-28 @max-xs:text-xs @lg:w-60 @lg:text-lg"
                                aria-live="polite"
                                title={rangeLabel}
                            >
                                <span className="@max-lg:hidden">{rangeLabel}</span>
                                <span className="@lg:hidden">{compactRangeLabel}</span>
                            </h2>
                            <Button variant="ghost" size="icon-sm" onClick={() => shift(1)} aria-label={t("v2.schedule.next")}>
                                <ChevronRight />
                            </Button>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="justify-self-end @max-sm:px-1.5 @max-sm:text-xs"
                            onClick={() => goTo(new Date())}
                            aria-label={t("v2.schedule.today")}
                            title={t("v2.schedule.today")}
                        >
                            <CalendarDays className="@min-[22rem]:hidden" />
                            <span className="@max-[22rem]:hidden">{t("v2.schedule.today")}</span>
                        </Button>
                    </div>
                    {view === "month" ? (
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
                </section>
            )}

            <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelectedId(null) }}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto p-0 sm:max-w-md" showCloseButton={false} aria-describedby={undefined}>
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
