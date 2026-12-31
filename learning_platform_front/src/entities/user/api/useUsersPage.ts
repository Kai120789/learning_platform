import { useEffect, useState } from "react"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import type { UserRoleEnum } from "@/shared/enums/user"
import { PAGE_SIZE, usePageSearch } from "@/shared/lib/usePageSearch"
import { getUsersWithPagination } from "./getUsersWithPagination"
import type { GetUsersWithPaginationResponse } from "../types/usersWithPagination"

export function useUsersPage(search: string, page: number, role: UserRoleEnum) {
    const dispatch = useAppDispatch()
    const [version, setVersion] = useState(0)
    const query = usePageSearch(search.replace(/^\s*@/, ""))
    const [response, setResponse] = useState<{
        page: number
        role: UserRoleEnum
        search: string
        version: number
        data?: GetUsersWithPaginationResponse
    }>()
    useEffect(() => {
        if (query === null) return
        const task = dispatch(getUsersWithPagination({ search: query, page, limit: PAGE_SIZE, role }))
        task.then((action) => {
            if (getUsersWithPagination.fulfilled.match(action)) {
                setResponse({ page, role, version, search: query, data: action.payload })
            } else if (!action.meta.aborted) {
                setResponse({ page, role, version, search: query })
            }
        })
        return () => task.abort()
    }, [query, page, role, dispatch, version])
    const current =
        response?.page === page &&
        response.role === role &&
        response.search === query &&
        response.version === version
            ? response
            : undefined
    return {
        data: current?.data,
        loading: !current,
        failed: !!current && !current.data,
        retry: () => setVersion((v) => v + 1),
    }
}
