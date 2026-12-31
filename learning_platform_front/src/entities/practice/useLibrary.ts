import { useLocation, useSearchParams } from "react-router-dom"
import { getRoutePractice } from "@/app/router/routePaths"
import { PAGE_SIZE, usePageSearch } from "@/shared/lib/usePageSearch"

function pageNumber(params: URLSearchParams) {
    const value = Number(params.get("page"))
    return Number.isInteger(value) && value > 0 && value <= 2147483647 ? value : 1
}

export function libraryQuery(params: URLSearchParams, kind: "library" | "student" | "queue" | "history") {
    const query = new URLSearchParams({ page: String(pageNumber(params)), limit: String(PAGE_SIZE) })
    const search = params.get("q")?.trim()
    if (search) query.set("search", search)
    const key = kind === "queue" ? "group" : kind === "history" ? "student" : "subject"
    const id = Number(params.get(key))
    if (Number.isSafeInteger(id) && id > 0) query.set(key + "_id", String(id))
    const status = params.get("status")
    if (status && (kind === "student" || kind === "history")) query.set("status", status)
    return "?" + query
}

export function useLibrary() {
    const [params, setParams] = useSearchParams()
    const { state } = useLocation()
    const query = params.get("q") ?? ""
    const waiting = usePageSearch(query) === null
    function filter(key: string, value: string) {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== "page" && key !== "view") next.delete("page")
        setParams(next, { replace: true, state })
    }
    function onPage(page: number) {
        filter("page", page > 1 ? String(page) : "")
        window.scrollTo({ top: 0 })
    }
    function clear() {
        const next = new URLSearchParams(params)
        for (const key of ["page", "q", "group", "student", "status", "subject"]) next.delete(key)
        setParams(next, { replace: true, state })
    }
    return { params, setParams, query, waiting, page: pageNumber(params), filter, onPage, clear }
}

export function useLibraryReturn(template = false) {
    const { state } = useLocation()
    return typeof state?.library === "string" && state.library.startsWith(getRoutePractice() + "?")
        ? state.library
        : getRoutePractice(template)
}
