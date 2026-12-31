import { useEffect, useState } from "react"
import { fetchTutorStudents } from "@/entities/tutor/api/getTutorStudents"
import type { UserShortInfo } from "@/entities/user"
import { PAGE_SIZE, usePageSearch } from "@/shared/lib/usePageSearch"
import { practiceApi, type Access, type StudentsPage } from "./api"

type Entry = { student: UserShortInfo; granted: boolean; access?: Access }
type Roster = { rows: Entry[]; count: number }
type Request = { id: number; adding: boolean; page: number; search: string }

async function fetchPage({ id, adding, page, search }: Request, signal: AbortSignal): Promise<Roster> {
    if (adding) {
        const data = await fetchTutorStudents({ page, limit: PAGE_SIZE, search, practiceId: id }, signal)
        return {
            rows: (data.students ?? []).map((row) => ({ student: row.student, granted: !!row.has_access })),
            count: data.count,
        }
    }
    const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), search })
    const data = await practiceApi.read<StudentsPage>("/" + id + "/students?" + query, signal)
    return {
        rows: (data.students ?? []).map((access) => ({
            student: access.student ?? { id: access.student_id, name: "", surname: "" },
            granted: true,
            access,
        })),
        count: data.count,
    }
}

export function useRoster(id: number, adding: boolean, page: number, search: string, selectedOnly: boolean) {
    const [version, setVersion] = useState(0)
    const query = usePageSearch(search)
    const key = JSON.stringify([id, adding, page, query, version])
    const [result, setResult] = useState<{ key: string; data?: Roster }>()
    useEffect(() => {
        if (query === null || selectedOnly) return
        const controller = new AbortController()
        fetchPage({ id, adding, page, search: query }, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) setResult({ key, data })
            })
            .catch(() => {
                if (!controller.signal.aborted) setResult({ key })
            })
        return () => controller.abort()
    }, [key, id, adding, page, query, selectedOnly])
    const current = result?.key === key ? result : undefined
    return {
        data: current?.data,
        loading: !selectedOnly && !current,
        failed: !selectedOnly && !!current && !current.data,
        reload: () => setVersion((v) => v + 1),
    }
}

// Members of selected groups may be outside the tutor's student list.
// Only resolve the overlap when the tutor explicitly adds a group.
export function useGrantedIDs(id: number, enabled: boolean) {
    const [version, setVersion] = useState(0)
    const [result, setResult] = useState<{ version: number; ids?: Set<number> }>()
    useEffect(() => {
        if (!enabled) return
        const controller = new AbortController()
        async function read() {
            const ids = new Set<number>()
            for (let page = 1; ; page++) {
                const data = await practiceApi.read<StudentsPage>(
                    "/" + id + "/students?page=" + page + "&limit=100",
                    controller.signal,
                )
                for (const row of data.students ?? []) ids.add(row.student_id)
                if (!data.students?.length || page * 100 >= data.count) return ids
            }
        }
        read()
            .then((ids) => {
                if (!controller.signal.aborted) setResult({ version, ids })
            })
            .catch(() => {
                if (!controller.signal.aborted) setResult({ version })
            })
        return () => controller.abort()
    }, [enabled, id, version])
    return {
        ids: enabled ? result?.ids : undefined,
        loading: enabled && result?.version !== version,
        failed: enabled && result?.version === version && !result.ids,
        reload: () => setVersion((v) => v + 1),
    }
}
