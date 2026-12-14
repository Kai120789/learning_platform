import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import type { BoardCursorEvent, BoardCursorPosition } from "@/entities/board"
import { boardCursorColor } from "../lib/cursorColors"

const CURSOR_IDLE_MS = 15_000
type Cursor = { position: BoardCursorPosition; expiresAt: number }
type CursorMap = Map<number, Cursor>

function filterCursors(cursors: CursorMap, keep: (cursor: Cursor, id: number) => boolean) {
    const entries = [...cursors].filter(([id, cursor]) => keep(cursor, id))
    return entries.length === cursors.size ? cursors : new Map(entries)
}

export function BoardCursorLayer({
    subscribe, userId, names, colors, camera,
}: {
    subscribe: (listener: (event: BoardCursorEvent) => void) => () => void
    userId: number
    names: ReadonlyMap<number, string>
    colors: ReadonlyMap<number, string>
    camera: { x: number; y: number; zoom: number }
}) {
    const { t } = useTranslation()
    const [cursors, setCursors] = useState<CursorMap>(() => new Map())

    useEffect(() => {
        const unsubscribe = subscribe(event => {
            if (!event) {
                setCursors(previous => previous.size ? new Map() : previous)
                return
            }
            if ("user_ids" in event) {
                const online = new Set(event.user_ids ?? [])
                setCursors(previous => filterCursors(previous, (_, id) => online.has(id)))
                return
            }
            if (event.user_id === userId) return
            const expiresAt = Date.now() + CURSOR_IDLE_MS
            setCursors(previous => {
                if (!event.position && !previous.has(event.user_id)) return previous
                const next = new Map(previous)
                if (event.position) next.set(event.user_id, { position: event.position, expiresAt })
                else next.delete(event.user_id)
                return next
            })
        })
        const interval = window.setInterval(() => {
            const now = Date.now()
            setCursors(previous => filterCursors(previous, cursor => cursor.expiresAt > now))
        }, 1000)
        return () => {
            unsubscribe()
            window.clearInterval(interval)
        }
    }, [subscribe, userId])

    return (
        <g pointerEvents="none" aria-hidden="true">
            {[...cursors].filter(([id]) => id !== userId).map(([id, { position }]) => {
                const color = colors.get(id) ?? boardCursorColor(id)
                const x = camera.x + position.x * camera.zoom
                const y = camera.y + position.y * camera.zoom
                const name = names.get(id) || t("board.remoteCursor", { id })
                return (
                    <g key={id} data-board-cursor={id} transform={`translate(${x} ${y})`}>
                        <path d="M1 1L4 18L8 12L15 10Z" fill={color} stroke="white" strokeWidth={1.5} strokeLinejoin="round" />
                        <foreignObject x={12} y={15} width={176} height={26}>
                            <span className="block w-fit max-w-full truncate rounded-md px-2 py-0.5 text-xs font-medium text-white"
                                style={{ backgroundColor: color }}>
                                {name}
                            </span>
                        </foreignObject>
                    </g>
                )
            })}
        </g>
    )
}
