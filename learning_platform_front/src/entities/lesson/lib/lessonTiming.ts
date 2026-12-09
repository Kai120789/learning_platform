import { addMinutes, differenceInCalendarDays, format, isSameDay } from "date-fns"
import type { Locale } from "date-fns"
import type { TFunction } from "i18next"
import type { LessonData } from "../types/types"

export const SOON_MINUTES = 15

export type LessonPhase = "scheduled" | "soon" | "overdue" | "live" | "completed" | "cancelled"

export function getLessonStart(lesson: LessonData) {
    return new Date(lesson.startTime)
}

export function getLessonEnd(lesson: LessonData) {
    const duration = lesson.duration && lesson.duration > 0 ? lesson.duration : 60
    return addMinutes(getLessonStart(lesson), duration)
}

export function getLessonPhase(lesson: LessonData, now = Date.now()): LessonPhase {
    if (lesson.status === "CANCELLED") return "cancelled"
    if (lesson.status === "COMPLETED") return "completed"
    if (lesson.status === "IN_PROCESS") return "live"
    const diff = getLessonStart(lesson).getTime() - now
    if (diff <= 0) return "overdue"
    if (diff <= SOON_MINUTES * 60_000) return "soon"
    return "scheduled"
}

/** Lesson still matters to the user: not cancelled/completed and not long over. */
export function isLessonActive(lesson: LessonData, now = Date.now()) {
    if (lesson.status === "CANCELLED" || lesson.status === "COMPLETED") return false
    if (lesson.status === "IN_PROCESS") return true
    return getLessonEnd(lesson).getTime() > now
}

export function formatLessonTimeRange(lesson: LessonData) {
    return `${format(getLessonStart(lesson), "HH:mm")}–${format(getLessonEnd(lesson), "HH:mm")}`
}

/** "через 25 мин", "сегодня в 10:00", "завтра в 11:00", "чт, 14 нояб. в 10:00" */
export function formatLessonWhen(lesson: LessonData, t: TFunction, locale: Locale, now = new Date()) {
    const start = getLessonStart(lesson)
    const minutes = Math.round((start.getTime() - now.getTime()) / 60_000)
    const time = format(start, "HH:mm")
    if (minutes > 0 && minutes < 60) return t("v2.when.inMinutes", { count: minutes })
    if (isSameDay(start, now)) return t("v2.when.todayAt", { time })
    const days = differenceInCalendarDays(start, now)
    if (days === 1) return t("v2.when.tomorrowAt", { time })
    if (days === -1) return t("v2.when.yesterdayAt", { time })
    return t("v2.when.dateAt", { date: format(start, "EEEEEE, d MMM", { locale }), time })
}

export function formatLessonDate(lesson: LessonData, locale: Locale) {
    return format(getLessonStart(lesson), "EEEE, d MMMM", { locale })
}
