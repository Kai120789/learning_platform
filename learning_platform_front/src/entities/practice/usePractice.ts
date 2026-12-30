import { useCallback, useEffect, useState } from "react"
import { practiceApi } from "./api"

export function usePractice<T>(path: string | null) {
    const [version, setVersion] = useState(0)
    const reload = useCallback(() => setVersion((v) => v + 1), [])
    const [state, setState] = useState<{ path: string; version: number; data?: T; failed?: boolean }>()
    useEffect(() => {
        if (path === null) return
        const controller = new AbortController()
        practiceApi
            .read<T>(path, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) setState({ path, version, data })
            })
            .catch(() => {
                if (!controller.signal.aborted) setState({ path, version, failed: true })
            })
        return () => controller.abort()
    }, [path, version])
    const current = state?.path === path ? state : undefined
    return {
        data: current?.data,
        failed: current?.failed,
        loading: path !== null && current?.version !== version,
        reload,
    }
}
