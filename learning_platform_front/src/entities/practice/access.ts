import { $api } from "@/app/providers/storeProvider/config/api"
import type { GroupResponse } from "@/entities/group/types/types"
import type { GetTutorStudentsResponse } from "@/entities/tutor/types/types"
import { getUsersShortInfo } from "@/entities/user/api/getUsersShortInfo"
import type { UserShortInfo } from "@/entities/user/types/types"
import { practiceApi, type Access } from "./api"

const api = import.meta.env.VITE_SERVER_ENDPOINT + "/api"

async function loadStudents(signal: AbortSignal) {
    const students: UserShortInfo[] = []
    for (let page = 1; ; page++) {
        const { data } = await $api.get<GetTutorStudentsResponse>(api + "/tutor/student", {
            params: { page, limit: 50 },
            signal,
        })
        if (!data.students?.length) break
        students.push(...data.students.map((row) => row.student))
        if (students.length >= data.count) break
    }
    return students
}

export async function accessDirectory(id: number, signal: AbortSignal) {
    const [access, students, groups] = await Promise.all([
        practiceApi.read<Access[] | null>("/" + id + "/students", signal),
        loadStudents(signal),
        $api.get<GroupResponse[] | null>(api + "/group/tutor", { signal }).then((res) => res.data ?? []),
    ])
    const people = new Map<number, UserShortInfo>()
    for (const student of students) people.set(student.id, student)
    for (const group of groups) for (const user of group.users ?? []) people.set(user.id, user)
    const missing = (access ?? []).map((row) => row.student_id).filter((id) => !people.has(id))
    if (missing.length && !signal.aborted) {
        const others = await getUsersShortInfo(missing).catch(() => [])
        for (const user of others) people.set(user.id, user)
    }
    return { access: access ?? [], students: [...people.values()], groups }
}
