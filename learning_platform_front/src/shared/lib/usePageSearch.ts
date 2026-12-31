import { useEffect, useState } from "react"

export const PAGE_SIZE = 20

// Suspend the previous request as soon as the user types.
export function usePageSearch(value: string) {
    const query = value.trim()
    const [settled, setSettled] = useState(query)
    useEffect(() => {
        if (settled === query) return
        const timer = window.setTimeout(() => setSettled(query), query ? 280 : 0)
        return () => window.clearTimeout(timer)
    }, [query, settled])
    return query === settled ? query : null
}
