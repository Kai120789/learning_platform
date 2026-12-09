import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { translate } from "@/shared/lib/translate"
import type { LessonInfo } from "@/features/lessonKit"

/** "Мини-группа" for real groups, "Индивидуально" for one-to-one students. */
export function lessonFormat(info: LessonInfo) {
    return info.group && (info.group.users?.length ?? 0) > 1 ? translate("interface.lesson.smallGroup") : translate("interface.lesson.oneOnOne")
}

/** Student-facing title: subject, not the student's own name. */
export function studentLessonTitle(info: LessonInfo) {
    return info.group ? subjectTitle(info.group.subject.title) : translate("interface.lesson.lesson")
}

