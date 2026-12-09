import type { LessonData, LessonPhase } from "@/entities/lesson"

export type CalendarLesson = {
    lesson: LessonData
    title: string
    phase: LessonPhase
}
