import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { useTranslation } from "react-i18next"
import { ArrowRight, GripVertical } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { cn } from "@/shared/lib/utils"

type Props = {
    index: number
    total: number
    preview: boolean
    disabled: boolean
    onMove: (to: number) => void
}

type Drop = { index: number; left: number; top: number; width: number }
type Drag = { x: number; y: number; drop?: Drop }

function dropAt(list: HTMLElement, from: number, x: number, y: number): Drop | undefined {
    const bounds = list.getBoundingClientRect()
    if (x < bounds.left - 12 || x > bounds.right + 12 || y < bounds.top - 24 || y > bounds.bottom + 24) return
    const cards = list.children
    let index = 0
    while (index + 1 < cards.length && cards[index + 1].getBoundingClientRect().top - 8 <= y) index++
    if (index === from) return
    const rect = cards[index].getBoundingClientRect()
    return { index, left: rect.left, width: rect.width, top: index < from ? rect.top - 8 : rect.bottom + 8 }
}

export function QuestionNumber({ index, total, preview, disabled, onMove }: Props) {
    const { t } = useTranslation()
    const [value, setValue] = useState<string | null>(null)
    const [drag, setDrag] = useState<Drag | null>(null)
    const dragged = useRef(false)
    const cancel = useRef<(() => void) | null>(null)
    useEffect(() => () => cancel.current?.(), [disabled, preview, index, total])

    const badge =
        "num grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-sm font-semibold text-accent-foreground"
    if (preview || total < 2) return <span className={badge}>{index + 1}</span>

    function start(event: ReactPointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0 || cancel.current) return
        const handle: HTMLButtonElement = event.currentTarget
        const card = handle.closest("li")
        const list = card?.parentElement
        if (!card || !list) return
        const { pointerId, clientX, clientY } = event
        const top = parseFloat(getComputedStyle(card).scrollMarginTop)
        const controller = new AbortController()
        const { signal } = controller
        let x = clientX
        let y = clientY
        let frame = 0
        dragged.current = false
        handle.setPointerCapture(pointerId)

        const update = () => {
            frame = 0
            // Scroll only near the edges of the usable area, below the sticky navigation.
            const distance = y < top + 44 ? y - top - 44 : Math.max(0, y - window.innerHeight + 64)
            if (distance) {
                const before = window.scrollY
                window.scrollBy(0, Math.max(-18, Math.min(18, distance / 3)))
                if (before !== window.scrollY) frame = requestAnimationFrame(update)
            }
            setDrag({ x, y, drop: dropAt(list, index, x, y) })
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
                if (!dragged.current && Math.hypot(x - clientX, y - clientY) < 6) return
                dragged.current = true
                if (!frame) frame = requestAnimationFrame(update)
            },
            { signal },
        )
        handle.addEventListener(
            "pointerup",
            (e) => {
                if (e.pointerId !== pointerId) return
                stop()
                if (!dragged.current) return
                const drop = dropAt(list, index, e.clientX, e.clientY)
                if (drop) onMove(drop.index)
            },
            { signal },
        )
        handle.addEventListener("lostpointercapture", stop, { signal })
        handle.addEventListener("pointercancel", stop, { signal })
        window.addEventListener("blur", stop, { signal })
        window.addEventListener(
            "keydown",
            (e) => {
                if (e.key === "Escape") stop()
            },
            { signal },
        )
    }

    const title = t("practice.moveTitle", { number: index + 1 })
    const position = Number(value)
    const valid = /^\d+$/.test(value ?? "") && position >= 1 && position <= total
    return (
        <>
            <button
                type="button"
                className={cn(
                    badge,
                    "touch-none cursor-grab select-none outline-none hover:ring-1 hover:ring-primary/40 focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing disabled:cursor-default",
                    drag && "bg-primary text-primary-foreground",
                )}
                disabled={disabled}
                title={t("practice.moveHint")}
                aria-label={title}
                onPointerDown={start}
                onClick={(event) => {
                    if (event.detail && dragged.current) return
                    setValue(String(index + 1))
                }}
            >
                {index + 1}
            </button>
            {drag && (
                <div className="pointer-events-none fixed inset-0 z-40" aria-hidden>
                    {drag.drop && (
                        <div
                            className="absolute h-0.5 rounded-full bg-primary"
                            style={{ left: drag.drop.left, top: drag.drop.top, width: drag.drop.width }}
                        />
                    )}
                    <span
                        className="num absolute flex items-center gap-1.5 rounded-lg border bg-popover px-3 py-2 text-sm font-semibold text-popover-foreground shadow-lift"
                        style={{
                            left: Math.min(drag.x + 12, window.innerWidth - 140),
                            top: Math.max(4, drag.y - 48),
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
                </div>
            )}
            {value !== null && (
                <Dialog
                    open
                    onOpenChange={(open) => {
                        if (!open) setValue(null)
                    }}
                >
                    <DialogContent className="sm:max-w-[340px]">
                        <DialogHeader>
                            <DialogTitle>{title}</DialogTitle>
                        </DialogHeader>
                        <form
                            className="grid gap-4"
                            onSubmit={(event) => {
                                event.preventDefault()
                                if (!valid || position === index + 1 || disabled) return
                                setValue(null)
                                onMove(position - 1)
                            }}
                        >
                            <label className="grid gap-2">
                                <span className="font-medium">{t("practice.newPosition")}</span>
                                <Input
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={value}
                                    aria-invalid={Boolean(value) && !valid}
                                    onFocus={(event) => event.target.select()}
                                    onChange={(event) => setValue(event.target.value)}
                                />
                            </label>
                            <DialogDescription
                                className={cn("-mt-2 text-xs", value && !valid && "text-destructive")}
                            >
                                {t("practice.positionRange", { max: total })}
                            </DialogDescription>
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setValue(null)}>
                                    {t("practice.cancel")}
                                </Button>
                                <Button type="submit" disabled={!valid || position === index + 1 || disabled}>
                                    {t("practice.move")}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </>
    )
}
