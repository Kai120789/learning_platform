import { translate } from "@/shared/lib/translate"
import { formatPersonName } from "@/entities/user"
import type { LessonInfo } from "@/features/lessonKit"

export function lessonPeople(info: LessonInfo) {
    return info.people.map((item) => ({ id: item.id, name: formatPersonName(item.person, item.id, translate("interface.lesson.student")) }))
}
