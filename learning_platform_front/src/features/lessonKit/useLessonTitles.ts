import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import type { GroupData } from "@/entities/group"
import type { LessonData } from "@/entities/lesson"
import {
    formatPersonName,
    formatPersonShort,
    getUserFullData,
    type Person,
} from "@/entities/user"
import { useGroups } from "./useLessons"

export type LessonInfo = {
    title: string
    group?: GroupData
    exactGroup: boolean
    people: Array<{ id: number; person?: Person }>
}

function sameSet(a: Set<number>, b: Set<number>) {
    if (a.size !== b.size) return false
    for (const value of a) if (!b.has(value)) return false
    return true
}

/**
 * The API has no lesson title yet, so we derive one from participants:
 * whole group → "Математика · Мини-группа", one student → name, otherwise first names.
 */
export function useLessonTitles() {
    const { t } = useTranslation()
    const { groups } = useGroups()

    const user = useAppSelector(getUserFullData)
    const directory = useMemo(() => {
        const people = new Map<number, Person>()
        for (const group of groups) {
            for (const member of group.users ?? []) people.set(member.id, member)
        }
        if (user) people.set(user.user.userID, { id: user.user.userID, name: user.userInfo.name, surname: user.userInfo.surname })
        return people
    }, [groups, user])
    const studentLabel = t("v2.lesson.student")

    return useCallback((lesson: LessonData): LessonInfo => {
        const people = lesson.userIds.map((id) => ({ id, person: directory.get(id) }))
        const lessonSet = new Set(lesson.userIds)

        if (lessonSet.size === 0) {
            return { title: t("v2.lesson.noParticipants"), exactGroup: false, people }
        }

        let partial: GroupData | undefined
        for (const group of groups) {
            const groupSet = new Set((group.users ?? []).map((user) => user.id))
            if (groupSet.size === 0) continue
            if (sameSet(groupSet, lessonSet)) {
                return { title: `${subjectTitle(group.subject.title)} · ${group.title}`, group, exactGroup: true, people }
            }
            if (!partial && lessonSet.size >= 2 && [...lessonSet].every((id) => groupSet.has(id))) {
                partial = group
            }
        }

        if (partial) {
            return {
                title: t("v2.lesson.partOfGroup", {
                    subject: subjectTitle(partial.subject.title),
                    group: partial.title,
                    count: lessonSet.size,
                    total: partial.users?.length ?? 0,
                }),
                group: partial,
                exactGroup: false,
                people,
            }
        }

        if (people.length === 1) {
            return { title: formatPersonName(people[0].person, people[0].id, studentLabel), exactGroup: false, people }
        }

        const shown = people.slice(0, 2).map((item) => formatPersonShort(item.person, item.id, studentLabel)).join(", ")
        const rest = people.length - 2
        return {
            title: rest > 0 ? `${shown} +${rest}` : shown,
            exactGroup: false,
            people,
        }
    }, [groups, directory, studentLabel, t])
}
