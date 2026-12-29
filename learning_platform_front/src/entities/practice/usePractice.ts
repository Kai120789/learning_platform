import { useEffect, useState } from "react"
import { practiceApi } from "./api"

export function usePractice<T>(path: string) {
    const [version, setVersion] = useState(0)
    const [state, setState] = useState<{ path: string; version: number; data?: T; failed?: boolean }>()
    useEffect(() => {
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
        loading: current?.version !== version,
        reload: () => setVersion((v) => v + 1),
    }
}
