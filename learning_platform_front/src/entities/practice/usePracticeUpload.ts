import { useEffect, useRef, useState } from "react"
import { practiceApi } from "./api"

type Transfer = { file: File; progress: number; current: number; total: number }

export function usePracticeUpload() {
    const [transfer, setTransfer] = useState<Transfer>()
    const active = useRef<AbortController | null>(null)
    useEffect(() => () => active.current?.abort(), [])

    async function send(file: File, index: number, total: number) {
        const controller = new AbortController()
        active.current = controller
        const update = (progress: number) => {
            if (active.current === controller) setTransfer({ file, progress, current: index + 1, total })
        }
        update(0)
        try {
            return await practiceApi.upload(file, controller.signal, update)
        } finally {
            if (active.current === controller) {
                active.current = null
                setTransfer(undefined)
            }
        }
    }

    return { send, transfer, cancelUpload: () => active.current?.abort() }
}
