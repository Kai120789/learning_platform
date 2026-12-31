import { useCallback, useEffect, useState } from "react"
import { practiceApi } from "./api"

export function usePractice<T>(path: string | null, pending?: (data: T) => boolean) {
    const [version, setVersion] = useState(0)
    const reload = useCallback(() => setVersion((v) => v + 1), [])
    const [state, setState] = useState<{
        path: string
        version: number
        data?: T
        failed?: boolean
        stale?: boolean
    }>()
    useEffect(() => {
        if (path === null) return
        const controller = new AbortController()
        let timer: number | undefined
        let waiting = false
        let running = false
        let retries = 0
        async function read(url: string) {
            if (running) return
            running = true
            window.clearTimeout(timer)
            try {
                const data = await practiceApi.read<T>(url, controller.signal)
                if (controller.signal.aborted) return
                setState({ path: url, version, data })
                waiting = pending?.(data) ?? false
            } catch {
                if (controller.signal.aborted) return
                if (waiting) setState((prev) => (prev?.path === url ? { ...prev, stale: true } : prev))
                else setState({ path: url, version, failed: true })
            } finally {
                running = false
                if (waiting && !controller.signal.aborted)
                    timer = window.setTimeout(refresh, ++retries <= 4 ? 1700 : 20000)
            }
        }
        function refresh() {
            if (path && waiting && !document.hidden) void read(path)
        }
        void read(path)
        if (pending) {
            document.addEventListener("visibilitychange", refresh)
            window.addEventListener("online", refresh)
        }
        return () => {
            controller.abort()
            window.clearTimeout(timer)
            document.removeEventListener("visibilitychange", refresh)
            window.removeEventListener("online", refresh)
        }
    }, [path, version, pending])
    const current = state?.path === path ? state : undefined
    return {
        data: current?.data,
        failed: current?.failed,
        stale: current?.stale,
        loading: path !== null && current?.version !== version,
        reload,
    }
}
