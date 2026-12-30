import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { ArrowRight, GripVertical } from "lucide-react"
import { cn } from "@/shared/lib/utils"

type Drop = { index: number; left: number; top: number; width: number }
type Drag = { x: number; y: number; drop?: Drop }

function dropAt(rows: HTMLElement[], from: number, x: number, y: number, margin: number): Drop | undefined {
    const first = rows[0].getBoundingClientRect()
    const last = rows[rows.length - 1].getBoundingClientRect()
    if (x < first.left - 48 || x > first.right + 48 || y < first.top - margin - 80 || y > last.bottom + 80)
        return

    // Count the rows above the pointer as if the dragged row had already been removed.
    let index = 0
    for (let i = 0; i < rows.length; i++) {
        if (i === from) continue
        const rect = rows[i].getBoundingClientRect()
        if (y < rect.top + rect.height / 2) break
        index++
    }
    if (index === from) return
    const target = rows[index].getBoundingClientRect()
    const before = index < from
    const neighbor = rows[before ? index - 1 : index + 1]?.getBoundingClientRect()
    const edge = before ? target.top : target.bottom
    const top = neighbor ? (edge + (before ? neighbor.bottom : neighbor.top)) / 2 : edge + (before ? -3 : 3)
    return { index, left: target.left, width: target.width, top }
}

function scrollParent(row: HTMLElement) {
    for (let el = row.parentElement; el && el !== document.body; el = el.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) return el
    }
    return null
}

type Props = {
    index: number
    total: number
    label: string
    hint: string
    disabled?: boolean
    onMove: (to: number) => void
    cardHint?: string
    onClick?: () => void
    children: ReactNode
    className?: string
}

export function ReorderHandle({
    index,
    total,
    label,
    hint,
    disabled,
    onMove,
    cardHint,
    onClick,
    children,
    className,
}: Props) {
    const [drag, setDrag] = useState<Drag | null>(null)
    const cancel = useRef<(() => void) | null>(null)
    useEffect(() => () => cancel.current?.(), [disabled, index, total])

    function start(event: ReactPointerEvent<HTMLElement>) {
        const handle: HTMLElement = event.currentTarget
        if (!event.isPrimary || event.button !== 0 || cancel.current || handle.matches(":disabled")) return
        const card = handle.closest<HTMLElement>("[data-reorder-row]")
        const list = card?.parentElement
        if (!card || !list) return
        const rows = Array.from(list.querySelectorAll<HTMLElement>(":scope > [data-reorder-row]"))
        if (rows.length !== total || rows[index] !== card) return
        const { pointerId, clientX, clientY } = event
        const scroller = scrollParent(card)
        const margin = parseFloat(getComputedStyle(card).scrollMarginTop) || 0
        const controller = new AbortController()
        const { signal } = controller
        let x = clientX
        let y = clientY
        let frame = 0
        let painted: Drag | undefined
        let dragged = false
        handle.setPointerCapture(pointerId)

        function update() {
            frame = 0
            const bounds = scroller?.getBoundingClientRect()
            const top = bounds?.top ?? margin
            const bottom = bounds?.bottom ?? window.innerHeight
            const distance = y < top + 48 ? y - top - 48 : Math.max(0, y - bottom + 48)
            if (distance) {
                // Keep the first and last insertion lines in view, even on a long page.
                const remaining =
                    distance < 0
                        ? top + 8 - rows[0].getBoundingClientRect().top
                        : rows[total - 1].getBoundingClientRect().bottom - bottom + 8
                if (remaining > 0) {
                    const before = scroller?.scrollTop ?? window.scrollY
                    const speed =
                        Math.sign(distance) *
                        Math.min(20, Math.ceil(Math.abs(distance) / 3), Math.ceil(remaining))
                    const viewport = scroller ?? window
                    viewport.scrollBy({ top: speed, behavior: "instant" })
                    if (before !== (scroller?.scrollTop ?? window.scrollY))
                        frame = requestAnimationFrame(update)
                }
            }
            painted = { x, y, drop: dropAt(rows, index, x, y, margin) }
            setDrag(painted)
        }
        function stop() {
            controller.abort()
            cancelAnimationFrame(frame)
            if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId)
            cancel.current = null
            setDrag(null)
        }
        cancel.current = stop
        handle.addEventListener(
            "pointermove",
            (e) => {
                if (e.pointerId !== pointerId) return
                x = e.clientX
                y = e.clientY
                if (!dragged && Math.hypot(x - clientX, y - clientY) < 5) return
                dragged = true
                if (!frame) frame = requestAnimationFrame(update)
            },
            { signal },
        )
        handle.addEventListener(
            "pointerup",
            (e) => {
                if (e.pointerId !== pointerId) return
                // Commit the displayed slot unless the last motion hasn't reached the screen yet.
                const drop =
                    painted && Math.hypot(painted.x - e.clientX, painted.y - e.clientY) <= 5
                        ? painted.drop
                        : dropAt(rows, index, e.clientX, e.clientY, margin)
                stop()
                if (dragged && drop && !handle.matches(":disabled")) onMove(drop.index)
            },
            { signal },
        )
        handle.addEventListener("lostpointercapture", stop, { signal })
        handle.addEventListener("pointercancel", stop, { signal })
        window.addEventListener("blur", stop, { signal })
        window.addEventListener(
            "scroll",
            () => {
                if (dragged && !frame) frame = requestAnimationFrame(update)
            },
            { signal, capture: true },
        )
        window.addEventListener(
            "keydown",
            (e) => {
                if (e.key === "Escape") {
                    e.preventDefault()
                    e.stopPropagation()
                    stop()
                }
            },
            { signal, capture: true },
        )
    }

    return (
        <>
            {cardHint && !disabled && total > 1 && (
                <div
                    aria-hidden="true"
                    title={cardHint}
                    onPointerDown={start}
                    className={cn(
                        "peer/card pointer-events-auto absolute inset-0 -z-10 touch-none cursor-grab select-none rounded-xl hover:ring-1 hover:ring-primary/40 active:cursor-grabbing",
                        drag && "bg-accent/30 ring-2 ring-primary/60 hover:ring-2 hover:ring-primary/60",
                    )}
                />
            )}
            {cardHint && total > 1 && (
                <GripVertical
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none -ml-1 -mr-1 size-4 shrink-0 text-muted-foreground/70 transition-colors peer-hover/card:text-primary",
                        drag && "text-primary",
                        disabled && "invisible",
                    )}
                />
            )}
            <button
                type="button"
                className={cn(
                    "select-none outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default",
                    cardHint ? "cursor-pointer" : "touch-none cursor-grab active:cursor-grabbing",
                    className,
                    !cardHint &&
                        drag &&
                            "bg-accent text-accent-foreground ring-2 ring-primary/60 hover:bg-accent hover:ring-2 hover:ring-primary/60",
                )}
                title={hint}
                aria-label={label}
                disabled={disabled || total < 2}
                onPointerDown={cardHint ? undefined : start}
                onClick={onClick}
                onKeyDown={(event) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
                    event.preventDefault()
                    const to = index + (event.key === "ArrowUp" ? -1 : 1)
                    if (!cancel.current && to >= 0 && to < total) onMove(to)
                }}
            >
                {children}
            </button>
            {drag &&
                createPortal(
                    <div className="pointer-events-none fixed inset-0 z-[100]" aria-hidden>
                        {drag.drop && (
                            <div
                                className="absolute h-0.5 -translate-y-1/2 rounded-full bg-primary before:absolute before:-left-0.5 before:-top-0.5 before:size-1.5 before:rounded-full before:bg-primary after:absolute after:-right-0.5 after:-top-0.5 after:size-1.5 after:rounded-full after:bg-primary"
                                style={{ left: drag.drop.left, top: drag.drop.top, width: drag.drop.width }}
                            />
                        )}
                        <span
                            className="num absolute flex items-center gap-1.5 rounded-lg border bg-popover px-3 py-2 text-sm font-semibold text-popover-foreground shadow-lift"
                            style={{
                                left: Math.max(4, Math.min(drag.x + 14, window.innerWidth - 144)),
                                top: Math.max(4, drag.y - 50),
                            }}
                        >
                            <GripVertical className="size-4 text-muted-foreground" />
                            {index + 1}
                            {drag.drop && (
                                <>
                                    <ArrowRight className="size-4" />
                                    {drag.drop.index + 1}
                                </>
                            )}
                        </span>
                    </div>,
                    document.body,
                )}
        </>
    )
}
