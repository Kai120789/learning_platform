import type { LessonInfo } from "@/features/lessonKit"

/** "Мини-группа" for real groups, "Индивидуально" for one-to-one students. */
export function lessonFormat(info: LessonInfo) {
    return info.group && (info.group.users?.length ?? 0) > 1 ? "Мини-группа" : "Индивидуально"
}

/** Student-facing title: subject, not the student's own name. */
export function studentLessonTitle(info: LessonInfo) {
    return info.group?.subject.title ?? "Занятие"
}

