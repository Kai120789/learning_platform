import { useCallback, useEffect, useRef, useState } from "react"
import { applyBoardMessage, buildBoardWsUrl, parseBoardMessage, serializeBoardMessage } from "../api/boardSocket"
import type { BoardClientMessage, BoardItem, PresenceMessage } from "../model/types"

export type BoardSocketStatus = "connecting" | "open" | "closed"

export function useBoardSocket(boardId: number) {
    const socketRef = useRef<WebSocket | null>(null)
    const [items, setItems] = useState<BoardItem[]>([])
    const [presenceIds, setPresenceIds] = useState<number[]>([])
    const [presenceSeen, setPresenceSeen] = useState(false)
    const [hasSnapshot, setHasSnapshot] = useState(false)
    const [version, setVersion] = useState(0)
    const [status, setStatus] = useState<BoardSocketStatus>(boardId > 0 ? "connecting" : "closed")
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!Number.isInteger(boardId) || boardId <= 0) return
        const socket = new WebSocket(buildBoardWsUrl(boardId))
        socketRef.current = socket

        socket.onopen = () => setStatus("open")
        socket.onclose = () => setStatus("closed")
        socket.onmessage = (event) => {
            const data = parseBoardMessage(String(event.data))
            if (!data) return
            if (data.envelope.type === "presence") {
                setPresenceSeen(true)
                setPresenceIds((data as PresenceMessage).user_ids ?? [])
                return
            }
            if (data.envelope.type === "snapshot") {
                setVersion(data.envelope.version)
                setHasSnapshot(true)
            } else setVersion((value) => value + 1)
            setItems((prev) => applyBoardMessage(prev, data))
        }

        return () => {
            socket.onopen = null
            socket.onclose = null
            socket.onmessage = null
            socket.close()
            socketRef.current = null
        }
    }, [attempt, boardId])

    const send = useCallback((message: BoardClientMessage) => {
        const socket = socketRef.current
        if (!socket || socket.readyState !== WebSocket.OPEN) return false
        socket.send(serializeBoardMessage(message))
        setItems((prev) => applyBoardMessage(prev, message))
        setVersion((value) => value + 1)
        return true
    }, [])

    const reconnect = useCallback(() => {
        setPresenceIds([])
        setPresenceSeen(false)
        setHasSnapshot(false)
        setItems([])
        setVersion(0)
        setStatus("connecting")
        setAttempt(value => value + 1)
    }, [])

    return { items, presenceIds, presenceSeen, hasSnapshot, version, status, send, reconnect }
}
