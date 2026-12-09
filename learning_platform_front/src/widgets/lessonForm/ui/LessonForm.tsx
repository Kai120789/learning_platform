import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { addDays, addMinutes, format } from "date-fns"
import { AlertTriangle, Loader2 } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { createBoard, getBoards, getTutorBoards } from "@/entities/board"
import {
    createLesson,
    getLessonEnd,
    getLessons,
    getLessonStart,
    isLessonActive,
    updateLesson,
    type LessonData,
} from "@/entities/lesson"
import { getUserFullData } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { useLessonStudentsSelection } from "../hooks/useLessonStudentsSelection"
import { LessonStudentsPicker } from "./LessonStudentsPicker"

const DURATIONS = [30, 45, 60, 90]
const REPEAT_OPTIONS = [1, 2, 4, 6, 8, 12]

type LessonFormProps = {
    mode: "create" | "edit"
    isOpen: boolean
    lesson?: LessonData | null
    defaultStart?: Date | null
    presetUserIds?: number[] | null
    onDone: () => void
    onCancel: () => void
}

type Errors = Partial<Record<"students" | "date" | "time" | "duration" | "meetLink" | "submit", string>>

function roundUp(date: Date, step = 5) {
    const next = new Date(date)
    next.setSeconds(0, 0)
    const rest = next.getMinutes() % step
    if (rest) next.setMinutes(next.getMinutes() + step - rest)
    return next
}

function defaultStartFor(defaultStart?: Date | null) {
    if (defaultStart) return defaultStart
    const next = roundUp(addMinutes(new Date(), 60), 30)
    return next
}

function isValidUrl(value: string) {
    try {
        const url = new URL(value)
        return url.protocol === "http:" || url.protocol === "https:"
    } catch {
        return false
    }
}

function FieldBlock({
    label,
    htmlFor,
    error,
    hint,
    children,
    className,
}: {
    label: string
    htmlFor?: string
    error?: string
    hint?: React.ReactNode
    children: React.ReactNode
    className?: string
}) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <label htmlFor={htmlFor} className="block text-sm font-medium">{label}</label>
            {children}
            {error ? (
                <p className="text-xs text-destructive" role="alert">{error}</p>
            ) : hint ? (
                <p className="text-xs text-muted-foreground">{hint}</p>
            ) : null}
        </div>
    )
}

export function LessonForm({
    mode,
    isOpen,
    lesson,
    defaultStart,
    presetUserIds,
    onDone,
    onCancel,
}: LessonFormProps) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const dispatch = useAppDispatch()
    const userId = useAppSelector(getUserFullData)?.user.userID
    const storedLessons = useAppSelector(getLessons)
    const allLessons = useMemo(() => storedLessons ?? [], [storedLessons])
    const boards = useAppSelector(getBoards) ?? []
    const describe = useLessonTitles()

    const initialStart = lesson ? new Date(lesson.startTime) : defaultStartFor(defaultStart)
    const lastLink = useMemo(() => (
        [...allLessons]
            .filter((item) => item.meetLink)
            .sort((a, b) => b.id - a.id)[0]?.meetLink ?? ""
    ), [allLessons])

    const [date, setDate] = useState(format(initialStart, "yyyy-MM-dd"))
    const [time, setTime] = useState(format(initialStart, "HH:mm"))
    const [duration, setDuration] = useState(lesson?.duration ?? 60)
    const [customDuration, setCustomDuration] = useState(lesson ? !DURATIONS.includes(lesson.duration) : false)
    const [meetLink, setMeetLink] = useState(lesson ? lesson.meetLink ?? "" : lastLink)
    const [linkFromHistory, setLinkFromHistory] = useState(!lesson && Boolean(lastLink))
    const [board, setBoard] = useState<string>(lesson?.boardId ? String(lesson.boardId) : "")
    const [repeat, setRepeat] = useState(1)
    const [errors, setErrors] = useState<Errors>({})
    const [submitting, setSubmitting] = useState(false)

    const seedIds = lesson?.userIds ?? presetUserIds ?? null
    const seedKey = lesson ? lesson.id : presetUserIds ? -1 : null
    const students = useLessonStudentsSelection({ isOpen, seedUserIDs: seedIds, seedKey })

    useEffect(() => {
        if (isOpen) dispatch(getTutorBoards())
    }, [dispatch, isOpen])

    const start = useMemo(() => {
        const value = new Date(`${date}T${time}`)
        return Number.isNaN(value.getTime()) ? null : value
    }, [date, time])

    const occurrences = useMemo(() => {
        if (!start) return []
        return Array.from({ length: mode === "create" ? repeat : 1 }, (_, index) => addDays(start, index * 7))
    }, [mode, repeat, start])

    const findConflict = (from: Date) => {
        const to = addMinutes(from, duration)
        return allLessons.find((item) => (
            item.id !== lesson?.id
            && isLessonActive(item)
            && getLessonStart(item) < to
            && getLessonEnd(item) > from
        ))
    }

    const conflict = useMemo(() => {
        for (const occurrence of occurrences) {
            const found = findConflict(occurrence)
            if (found) return found
        }
        return undefined
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [occurrences, duration, allLessons, lesson?.id])

    const suggestFreeTime = () => {
        if (!start) return
        let candidate = start
        for (let i = 0; i < 24; i += 1) {
            const clash = findConflict(candidate)
            if (!clash) break
            candidate = roundUp(getLessonEnd(clash), 5)
        }
        setDate(format(candidate, "yyyy-MM-dd"))
        setTime(format(candidate, "HH:mm"))
    }

    const validate = (): Errors => {
        const next: Errors = {}
        if (students.selectedUsers.length === 0) next.students = t("createLesson.studentsRequired")
        if (!date) next.date = t("v2.lessonForm.dateRequired")
        if (!time) next.time = t("v2.lessonForm.timeRequired")
        if (start && mode === "create" && start.getTime() < Date.now() - 60_000) next.date = t("v2.lessonForm.pastTime")
        if (!duration || duration < 15 || duration > 300) next.duration = t("v2.lessonForm.durationRange")
        if (meetLink.trim() && !isValidUrl(meetLink.trim())) next.meetLink = t("v2.lessonForm.badLink")
        return next
    }

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const nextErrors = validate()
        setErrors(nextErrors)
        if (Object.keys(nextErrors).length > 0 || !start || !userId) return

        setSubmitting(true)
        const userIds = students.selectedUsers.map((user) => user.id)
        let boardId: number | null = board && board !== "new" ? Number(board) : null

        if (board === "new") {
            const label = describeSelection()
            const created = await dispatch(createBoard({ title: `${label} · ${format(start, "d MMM", { locale })}` }))
            if (created.meta.requestStatus === "fulfilled") {
                boardId = (created.payload as { id: number }).id
            } else {
                setSubmitting(false)
                setErrors({ submit: t("v2.lessonForm.boardCreateError") })
                return
            }
        }

        if (mode === "edit" && lesson) {
            const initial = new Set(lesson.userIds)
            const current = new Set(userIds)
            const response = await dispatch(updateLesson({
                id: lesson.id,
                board_id: boardId,
                meet_link: meetLink.trim() || null,
                start_time: start.toISOString(),
                duration,
                user_ids: userIds.filter((id) => !initial.has(id)),
                deleted_user_ids: lesson.userIds.filter((id) => !current.has(id)),
                media_items: [],
                deleted_media_ids: [],
            }))
            setSubmitting(false)
            if (response.meta.requestStatus === "fulfilled") {
                dispatch(notificationActions.addNotification({ message: t("editLesson.success"), type: "success" }))
                onDone()
            } else {
                setErrors({ submit: t("v2.lessonForm.saveError") })
            }
            return
        }

        let created = 0
        for (const occurrence of occurrences) {
            const response = await dispatch(createLesson({
                tutor_id: userId,
                board_id: boardId,
                meet_link: meetLink.trim() || null,
                start_time: occurrence.toISOString(),
                duration,
                user_ids: userIds,
                media_items: [],
            }))
            if (response.meta.requestStatus === "fulfilled") created += 1
        }
        setSubmitting(false)

        if (created === occurrences.length) {
            dispatch(notificationActions.addNotification({
                message: t("v2.lessonForm.created", { count: created }),
                type: "success",
            }))
            onDone()
        } else if (created > 0) {
            dispatch(notificationActions.addNotification({
                message: t("v2.lessonForm.createdPartly", { count: created, total: occurrences.length }),
                type: "warning",
            }))
            onDone()
        } else {
            setErrors({ submit: t("v2.lessonForm.createError") })
        }
    }

    function describeSelection() {
        const preview: LessonData = {
            id: -1,
            startTime: start?.toISOString() ?? new Date().toISOString(),
            duration,
            tutorId: userId ?? 0,
            status: "SCHEDULED",
            userIds: students.selectedUsers.map((user) => user.id),
            mediaItems: [],
        }
        return describe(preview).title
    }

    const summary = start
        ? [
            `${format(start, "EEEEEE, d MMM, HH:mm", { locale })}–${format(addMinutes(start, duration), "HH:mm")}`,
            t("v2.lesson.participantsCount", { count: students.selectedUsers.length }),
            mode === "create" && repeat > 1 ? t("v2.lessonForm.weeklyTimes", { count: repeat }) : null,
        ].filter(Boolean).join(" · ")
        : ""

    const submitLabel = mode === "edit"
        ? t("common.save")
        : repeat > 1
            ? t("v2.lessonForm.createMany", { count: repeat })
            : t("lessons.create")

    return (
        <form className="w-full space-y-5" onSubmit={onSubmit} noValidate>
            <section className="space-y-2">
                <h3 className="text-sm font-semibold">{t("v2.lessonForm.who")}</h3>
                <LessonStudentsPicker
                    groups={students.groups}
                    studentsTab={students.studentsTab}
                    onStudentsTabChange={students.setStudentsTab}
                    selectedUsers={students.selectedUsers}
                    selectedUserIDs={students.selectedUserIDs}
                    expandedGroupIDs={students.expandedGroupIDs}
                    onToggleExpanded={students.toggleExpanded}
                    onToggleGroup={students.toggleGroup}
                    onToggleUser={(user) => {
                        students.toggleUser(user)
                        setErrors((prev) => ({ ...prev, students: undefined }))
                    }}
                    onRemoveUsers={students.removeUsers}
                    search={students.search}
                    onSearchChange={students.setSearch}
                    searchCandidates={students.searchCandidates}
                    isSearchLoading={students.isSearchLoading}
                    searchPage={students.searchPage}
                    canLoadMore={students.canLoadMore}
                    onLoadMore={students.loadMore}
                />
                {errors.students && <p className="text-xs text-destructive" role="alert">{errors.students}</p>}
            </section>

            <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t("v2.lessonForm.when")}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                    <FieldBlock label={t("v2.lessonForm.date")} htmlFor="lesson-date" error={errors.date}>
                        <Input
                            id="lesson-date"
                            type="date"
                            value={date}
                            aria-invalid={Boolean(errors.date)}
                            onChange={(event) => setDate(event.target.value)}
                        />
                    </FieldBlock>
                    <FieldBlock label={t("v2.lessonForm.time")} htmlFor="lesson-time" error={errors.time}>
                        <Input
                            id="lesson-time"
                            type="time"
                            step={300}
                            value={time}
                            aria-invalid={Boolean(errors.time)}
                            onChange={(event) => setTime(event.target.value)}
                        />
                    </FieldBlock>
                </div>

                <FieldBlock label={t("createLesson.duration")} error={errors.duration}>
                    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("createLesson.duration")}>
                        {DURATIONS.map((value) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={!customDuration && duration === value}
                                onClick={() => {
                                    setCustomDuration(false)
                                    setDuration(value)
                                }}
                                className={cn(
                                    "h-9 min-w-14 cursor-pointer rounded-full border px-3 text-sm font-medium transition-colors",
                                    !customDuration && duration === value
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-border bg-background hover:bg-muted",
                                )}
                            >
                                {t("common.minutes", { count: value })}
                            </button>
                        ))}
                        <button
                            type="button"
                            aria-pressed={customDuration}
                            onClick={() => setCustomDuration(true)}
                            className={cn(
                                "h-9 cursor-pointer rounded-full border px-3 text-sm font-medium transition-colors",
                                customDuration ? "border-primary bg-primary/10 text-primary" : "border-border bg-background hover:bg-muted",
                            )}
                        >
                            {t("v2.lessonForm.other")}
                        </button>
                        {customDuration && (
                            <Input
                                type="number"
                                min={15}
                                max={300}
                                step={5}
                                className="h-9 w-24"
                                aria-label={t("v2.lessonForm.minutes")}
                                value={duration}
                                onChange={(event) => setDuration(Number(event.target.value))}
                            />
                        )}
                    </div>
                </FieldBlock>

                {conflict && (
                    <div className="flex flex-col gap-2 rounded-lg bg-[var(--status-warn-bg)] px-3 py-2.5 text-sm text-[var(--status-warn-fg)] sm:flex-row sm:items-center">
                        <AlertTriangle className="size-4 shrink-0" aria-hidden />
                        <span className="flex-1">
                            {t("v2.lessonForm.conflict", {
                                time: `${format(getLessonStart(conflict), "d MMM, HH:mm", { locale })}–${format(getLessonEnd(conflict), "HH:mm")}`,
                                title: describe(conflict).title,
                            })}
                        </span>
                        <button type="button" onClick={suggestFreeTime} className="cursor-pointer self-start font-semibold underline-offset-2 hover:underline sm:self-auto">
                            {t("v2.lessonForm.pickFree")}
                        </button>
                    </div>
                )}

                {mode === "create" && (
                    <FieldBlock
                        label={t("v2.lessonForm.repeat")}
                        htmlFor="lesson-repeat"
                        hint={repeat > 1 && start
                            ? t("v2.lessonForm.repeatHint", { date: format(addDays(start, (repeat - 1) * 7), "d MMMM", { locale }) })
                            : undefined}
                    >
                        <NativeSelect id="lesson-repeat" value={repeat} onChange={(event) => setRepeat(Number(event.target.value))}>
                            {REPEAT_OPTIONS.map((value) => (
                                <option key={value} value={value}>
                                    {value === 1 ? t("v2.lessonForm.noRepeat") : t("v2.lessonForm.weeklyTimes", { count: value })}
                                </option>
                            ))}
                        </NativeSelect>
                    </FieldBlock>
                )}
            </section>

            <section className="space-y-3">
                <h3 className="text-sm font-semibold">{t("v2.lessonForm.how")}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                    <FieldBlock
                        label={t("createLesson.meetLink")}
                        htmlFor="lesson-link"
                        error={errors.meetLink}
                        hint={linkFromHistory && meetLink === lastLink ? (
                            <>
                                {t("v2.lessonForm.linkFromHistory")}{" "}
                                <button
                                    type="button"
                                    className="cursor-pointer font-medium text-primary hover:underline"
                                    onClick={() => {
                                        setMeetLink("")
                                        setLinkFromHistory(false)
                                    }}
                                >
                                    {t("v2.lessonForm.clear")}
                                </button>
                            </>
                        ) : t("v2.lessonForm.linkHint")}
                    >
                        <Input
                            id="lesson-link"
                            type="url"
                            inputMode="url"
                            placeholder="https://meet.google.com/…"
                            value={meetLink}
                            aria-invalid={Boolean(errors.meetLink)}
                            onChange={(event) => setMeetLink(event.target.value)}
                        />
                    </FieldBlock>
                    <FieldBlock label={t("createLesson.board")} htmlFor="lesson-board" hint={t("v2.lessonForm.boardHint")}>
                        <NativeSelect id="lesson-board" value={board} onChange={(event) => setBoard(event.target.value)}>
                            <option value="">{t("v2.lessonForm.noBoard")}</option>
                            <option value="new">{t("v2.lessonForm.newBoard")}</option>
                            {boards.map((item) => (
                                <option key={item.id} value={item.id}>{item.title}</option>
                            ))}
                        </NativeSelect>
                    </FieldBlock>
                </div>
            </section>

            {errors.submit && (
                <p className="rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-sm text-[var(--status-danger-fg)]" role="alert">
                    {errors.submit}
                </p>
            )}

            <div className="sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-col gap-3 border-t border-border bg-popover px-5 py-4 sm:flex-row sm:items-center">
                <p className="min-w-0 flex-1 text-sm text-muted-foreground first-letter:uppercase">{summary}</p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                    <Button type="button" variant="outline" onClick={onCancel}>{t("v2.common.cancel")}</Button>
                    <Button type="submit" disabled={submitting}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        {submitLabel}
                    </Button>
                </div>
            </div>
        </form>
    )
}
