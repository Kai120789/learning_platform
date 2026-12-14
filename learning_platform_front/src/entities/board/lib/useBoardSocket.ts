import { useCallback, useEffect, useRef, useState } from "react"
import { applyBoardMessage, buildBoardWsUrl, parseBoardMessage, serializeBoardMessage } from "../api/boardSocket"
import type { BoardClientMessage, BoardCursorMessage, BoardCursorPosition, BoardCursorUpdate, BoardItem, PresenceMessage } from "../model/types"

export type BoardSocketStatus = "connecting" | "open" | "closed"

const CURSOR_INTERVAL_MS = 40
const CURSOR_BUFFER_LIMIT = 16 * 1024
export type BoardCursorEvent = BoardCursorMessage | PresenceMessage | null
type CursorListener = (message: BoardCursorEvent) => void

export function useBoardSocket(boardId: number) {
    const socketRef = useRef<WebSocket | null>(null)
    const cursorListeners = useRef(new Set<CursorListener>())
    const cursorSend = useRef<{ timer?: number; position?: BoardCursorPosition; lastSent: number }>({ lastSent: -Infinity })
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
        const cursor = cursorSend.current

        socket.onopen = () => setStatus("open")
        socket.onclose = () => {
            cursorListeners.current.forEach(listener => listener(null))
            setStatus("closed")
        }
        socket.onmessage = (event) => {
            const data = parseBoardMessage(String(event.data))
            if (!data) return
            if (data.envelope.type === "cursor") {
                const message = data as BoardCursorMessage
                if (message.envelope.board_id === boardId && Number.isSafeInteger(message.user_id) && message.user_id > 0
                    && (message.position === null || (Number.isFinite(message.position?.x) && Number.isFinite(message.position?.y)))) {
                    cursorListeners.current.forEach(listener => listener(message))
                }
                return
            }
            if (data.envelope.type === "presence") {
                const presence = data as PresenceMessage
                setPresenceSeen(true)
                setPresenceIds(presence.user_ids ?? [])
                cursorListeners.current.forEach(listener => listener(presence))
                return
            }
            if (data.envelope.type === "snapshot") {
                setVersion(data.envelope.version)
                setHasSnapshot(true)
            } else setVersion((value) => value + 1)
            setItems((prev) => applyBoardMessage(prev, data))
        }

        return () => {
            window.clearTimeout(cursor.timer)
            cursor.timer = undefined
            cursor.position = undefined
            cursor.lastSent = -Infinity
            socket.onopen = null
            socket.onclose = null
            socket.onmessage = null
            socket.close()
            socketRef.current = null
        }
    }, [attempt, boardId])

    const subscribeCursors = useCallback((listener: CursorListener) => {
        const listeners = cursorListeners.current
        listeners.add(listener)
        return () => { listeners.delete(listener) }
    }, [])

    const sendCursor = useCallback((position: BoardCursorPosition | null) => {
        const socket = socketRef.current
        const cursor = cursorSend.current
        if (!socket || socket.readyState !== WebSocket.OPEN) return
        const publish = (next: BoardCursorPosition | null) => {
            if (socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > CURSOR_BUFFER_LIMIT) return
            const message: BoardCursorUpdate = { envelope: { type: "cursor", board_id: boardId, version: 0 }, position: next }
            socket.send(JSON.stringify(message))
            cursor.lastSent = performance.now()
        }

        if (position === null) {
            window.clearTimeout(cursor.timer)
            cursor.timer = undefined
            cursor.position = undefined
            if (Number.isFinite(cursor.lastSent)) {
                publish(null)
                cursor.lastSent = -Infinity
            }
            return
        }

        cursor.position = position
        if (cursor.timer !== undefined) return
        const flush = () => {
            cursor.timer = undefined
            if (cursor.position) publish(cursor.position)
            cursor.position = undefined
        }
        const delay = CURSOR_INTERVAL_MS - (performance.now() - cursor.lastSent)
        if (delay <= 0) flush()
        else cursor.timer = window.setTimeout(flush, delay)
    }, [boardId])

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

    return { items, presenceIds, presenceSeen, hasSnapshot, version, status, send, sendCursor, subscribeCursors, reconnect }
}
