import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import {
    Check,
    Circle,
    Eraser,
    Expand,
    Hand,
    Minus,
    Pencil,
    Plus,
    Redo2,
    Square,
    Trash2,
    Undo2,
    X,
} from "lucide-react"
import type { Annotation } from "@/entities/practice/api"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"
import { Textarea } from "@/shared/ui/Textarea"
import { cn } from "@/shared/lib/utils"

type Point = [number, number]
export type PhotoProps = {
    name: string
    url: string
    objects: Annotation[]
    change?: (objects: Annotation[], delay?: boolean) => void
    message?: string
}
const colors = ["#dc2626", "#2563eb", "#059669", "#d97706"]
const tools = {
    pencil: Pencil,
    rectangle: Square,
    ellipse: Circle,
    erase: Eraser,
    pan: Hand,
}

function markColor(mark: Annotation) {
    return colors.includes(mark.color) ? mark.color : colors[0]
}

function Shapes({ objects, select }: { objects: Annotation[]; select?: (id: string) => void }) {
    return objects.map((m, i) => {
        const x = m.x * 1000,
            y = m.y * 1000,
            w = m.width * 1000,
            h = m.height * 1000
        const props = {
            stroke: markColor(m),
            fill: "none",
            // 4px on an 800px photo, independent of the selected tool or annotation.
            strokeWidth: "max(1.5px, 0.5cqw)",
            vectorEffect: "non-scaling-stroke",
        }
        return (
            <g
                key={m.id || i}
                onClick={select ? () => select(m.id) : undefined}
                className={select ? "cursor-pointer" : undefined}
            >
                {m.type === "pencil" ? (
                    <polyline
                        {...props}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={m.points?.map(([px, py]) => [px * 1000, py * 1000].join(",")).join(" ")}
                    />
                ) : m.type === "ellipse" ? (
                    <ellipse {...props} cx={x + w / 2} cy={y + h / 2} rx={w / 2} ry={h / 2} />
                ) : (
                    <rect {...props} x={x} y={y} width={w} height={h} />
                )}
            </g>
        )
    })
}

// Try the other corners when adjacent marks would share a pin, especially on narrow photos.
function pinPositions(objects: Annotation[], width: number, height: number) {
    const placed: Point[] = []
    for (const mark of objects) {
        const x = mark.x * width - 16
        const y = mark.y * height - 20
        const right = x + Math.max(30, mark.width * width + 8)
        const bottom = y + Math.max(30, mark.height * height + 16)
        const underline = mark.type === "pencil" && mark.height * height < 12
        const candidates: Point[] = [
            [x, underline ? bottom : y],
            [right, underline ? bottom : y],
            [x, underline ? y : bottom],
            [right, underline ? y : bottom],
            [x - 30, y],
            [x, y - 30],
        ]
        const positions = candidates.map<Point>(([left, top]) => [
            Math.max(0, Math.min(left, width - 24)),
            Math.max(0, Math.min(top, height - 24)),
        ])
        const free = positions.find(([left, top]) =>
            placed.every(([px, py]) => Math.hypot(left - px, top - py) >= 28),
        )
        placed.push(free ?? positions[0])
    }
    return placed
}

function PhotoPins({
    objects,
    active,
    select,
    editing = false,
}: {
    objects: Annotation[]
    active?: string
    select: (id?: string) => void
    editing?: boolean
}) {
    const { t } = useTranslation()
    const layer = useRef<HTMLDivElement>(null)
    const [[width, height], setSize] = useState<Point>([0, 0])
    const hasPins = objects.length > 0
    useEffect(() => {
        if (!hasPins || !layer.current) return
        const observer = new ResizeObserver(([entry]) => {
            setSize([entry.contentRect.width, entry.contentRect.height])
        })
        observer.observe(layer.current)
        return () => observer.disconnect()
    }, [hasPins])
    if (!hasPins) return null
    const positions = pinPositions(objects, width, height)
    return (
        <div ref={layer} className="pointer-events-none absolute inset-0">
            {width > 0 &&
                height > 0 &&
                objects.map((mark, i) => {
                    const label = t("review.mark", { n: i + 1 })
                    const selected = active === mark.id
                    const pin = (
                        <button
                            type="button"
                            key={mark.id}
                            id={editing ? "pin-" + mark.id : undefined}
                            onClick={editing ? () => select(mark.id) : undefined}
                            aria-label={label}
                            className={cn(
                                "pointer-events-auto absolute grid size-6 cursor-pointer place-items-center rounded-full text-xs font-semibold text-white ring-2 ring-white outline-offset-2 outline-primary hover:brightness-90 focus-visible:outline-2",
                                selected && "outline-2",
                            )}
                            style={{
                                backgroundColor: markColor(mark),
                                left: positions[i][0],
                                top: positions[i][1],
                            }}
                        >
                            {i + 1}
                        </button>
                    )
                    if (editing) return pin
                    return (
                        <Popover
                            key={mark.id}
                            open={selected}
                            onOpenChange={(open) => select(open ? mark.id : undefined)}
                        >
                            <PopoverTrigger asChild>{pin}</PopoverTrigger>
                            <PopoverContent
                                side="top"
                                sideOffset={10}
                                collisionPadding={12}
                                hideWhenDetached
                                aria-label={label}
                                className="z-[60] max-w-[calc(100vw-1.5rem)] gap-1.5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-2 font-semibold">
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{ backgroundColor: markColor(mark) }}
                                        />
                                        {label}
                                    </span>
                                    <Button
                                        type="button"
                                        size="icon-xs"
                                        variant="ghost"
                                        aria-label={t("v2.common.close")}
                                        onClick={() => select()}
                                    >
                                        <X />
                                    </Button>
                                </div>
                                <p className="max-h-[min(35dvh,16rem)] overflow-auto overscroll-contain whitespace-pre-wrap [overflow-wrap:anywhere]">
                                    {mark.comment?.trim() || t("review.noComment")}
                                </p>
                            </PopoverContent>
                        </Popover>
                    )
                })}
        </div>
    )
}

export function ReviewPhoto({ link, ...props }: PhotoProps & { link: ReactNode }) {
    const { name, url, objects, change } = props
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const [failed, setFailed] = useState(false)
    const [active, setActive] = useState<string>()
    function show() {
        setActive(undefined)
        setOpen(true)
    }
    if (failed)
        return (
            <div className="space-y-1 text-sm">
                {link}
                <p className="text-muted-foreground">{t("practice.previewFailed")}</p>
            </div>
        )

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {link}
                <Button type="button" variant="outline" size="sm" onClick={show}>
                    {change ? <Pencil /> : <Expand />}
                    {t(change ? "review.annotate" : "review.view")}
                </Button>
            </div>
            <div className="relative mx-auto w-fit max-w-full">
                <button
                    type="button"
                    className="relative block max-w-full cursor-zoom-in overflow-hidden rounded-lg border"
                    onClick={show}
                >
                    <img
                        className="block h-auto w-auto max-w-full"
                        loading="lazy"
                        src={url}
                        alt={name}
                        onError={() => setFailed(true)}
                    />
                    <svg
                        className="@container absolute inset-0 size-full"
                        viewBox="0 0 1000 1000"
                        preserveAspectRatio="none"
                        aria-hidden
                    >
                        <Shapes objects={objects} />
                    </svg>
                </button>
                <PhotoPins objects={objects} active={active} select={setActive} />
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
                {open && <PhotoDialog {...props} close={() => setOpen(false)} />}
            </Dialog>
        </div>
    )
}

function position(event: PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect()
    const unit = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 10000) / 10000
    return [unit((event.clientX - rect.left) / rect.width), unit((event.clientY - rect.top) / rect.height)]
}

function PhotoDialog({ url, name, objects, change, close, message }: PhotoProps & { close: () => void }) {
    const { t } = useTranslation()
    const [tool, setTool] = useState<keyof typeof tools>("pencil")
    const [color, setColor] = useState(colors[0])
    const [ratio, setRatio] = useState(1)
    const [zoom, setZoom] = useState(1)
    const [active, setActive] = useState<string | undefined>(change ? objects[0]?.id : undefined)
    const [past, setPast] = useState<Annotation[][]>([])
    const [future, setFuture] = useState<Annotation[][]>([])
    const [stroke, setStroke] = useState<{ start: Point; mark: Annotation }>()
    function replace(next: Annotation[], id?: string) {
        setPast((rows) => [...rows.slice(-39), objects])
        setFuture([])
        setActive(id)
        if (id)
            requestAnimationFrame(() =>
                document.getElementById("annotation-" + id)?.scrollIntoView({ block: "nearest" }),
            )
        change?.(next)
    }
    function remove(id: string) {
        replace(objects.filter((m) => m.id !== id))
    }
    function begin(e: PointerEvent<SVGSVGElement>) {
        if (!change || tool === "pan" || tool === "erase" || !e.isPrimary || e.button !== 0) return
        const start = position(e)
        e.currentTarget.setPointerCapture(e.pointerId)
        setStroke({
            start,
            mark: {
                id: crypto.randomUUID(),
                type: tool,
                color,
                comment: "",
                x: start[0],
                y: start[1],
                width: 0,
                height: 0,
                points: tool === "pencil" ? [start] : undefined,
            },
        })
    }
    function draw(e: PointerEvent<SVGSVGElement>, end = false) {
        if (!stroke || !e.currentTarget.hasPointerCapture(e.pointerId)) return
        const point = position(e)
        const { start, mark } = stroke
        const points = mark.points ? [...mark.points, point] : undefined
        const x = Math.min(point[0], points ? mark.x : start[0])
        const y = Math.min(point[1], points ? mark.y : start[1])
        const width = Math.max(point[0], points ? mark.x + mark.width : start[0]) - x
        const height = Math.max(point[1], points ? mark.y + mark.height : start[1]) - y
        const next = {
            ...mark,
            x,
            y,
            width: Math.min(width, 1 - x),
            height: Math.min(height, 1 - y),
            points,
        }
        if (!end) {
            setStroke({ start, mark: next })
            return
        }
        setStroke(undefined)
        if ((points ? Math.max(width, height) : Math.min(width, height)) > 0.002)
            replace([...objects, next], mark.id)
    }
    function history(undo: boolean) {
        const source = undo ? past : future
        const row = source.at(-1)
        if (!row) return
        if (undo) {
            setPast(past.slice(0, -1))
            setFuture([...future, objects])
        } else {
            setFuture(future.slice(0, -1))
            setPast([...past, objects])
        }
        change?.(row)
        setActive(row.at(-1)?.id)
    }
    function select(id?: string) {
        if (!change || !id) {
            setActive(id)
            return
        }
        if (tool === "erase") {
            remove(id)
            return
        }
        setActive(id)
        document.getElementById("annotation-" + id)?.scrollIntoView({ block: "nearest" })
    }
    return (
        <DialogContent
            aria-describedby={undefined}
            className="flex max-h-[95dvh] flex-col gap-3 p-4 sm:max-w-[min(1120px,94vw)] sm:p-5"
        >
            <DialogHeader>
                <DialogTitle className="truncate">{name}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-wrap items-center gap-2">
                {change && (
                    <>
                        <div className="flex gap-0.5 rounded-xl border p-1">
                            {Object.entries(tools).map(([key, Icon]) => (
                                <Button
                                    type="button"
                                    key={key}
                                    size="icon-sm"
                                    variant={tool === key ? "secondary" : "ghost"}
                                    className={tool === key ? "bg-accent text-accent-foreground" : ""}
                                    aria-pressed={tool === key}
                                    title={t("review." + key)}
                                    aria-label={t("review." + key)}
                                    onClick={() => setTool(key as keyof typeof tools)}
                                >
                                    <Icon />
                                </Button>
                            ))}
                        </div>
                        <div className="flex gap-2 px-1">
                            {colors.map((c, i) => (
                                <button
                                    type="button"
                                    key={c}
                                    className="grid size-6 cursor-pointer place-items-center rounded-full text-white"
                                    style={{ backgroundColor: c }}
                                    aria-label={t("review.color" + i)}
                                    aria-pressed={color === c}
                                    onClick={() => {
                                        setColor(c)
                                        if (tool === "erase") setTool("pencil")
                                    }}
                                >
                                    {color === c && <Check className="size-4" />}
                                </button>
                            ))}
                        </div>
                        <div className="flex gap-1">
                            <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={t("review.undo")}
                                disabled={!past.length}
                                onClick={() => history(true)}
                            >
                                <Undo2 />
                            </Button>
                            <Button
                                type="button"
                                size="icon-sm"
                                variant="ghost"
                                aria-label={t("review.redo")}
                                disabled={!future.length}
                                onClick={() => history(false)}
                            >
                                <Redo2 />
                            </Button>
                        </div>
                    </>
                )}
                <div className="ml-auto flex items-center gap-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("review.smaller")}
                        onClick={() => setZoom(zoom - 0.5)}
                        disabled={zoom <= 1}
                    >
                        <Minus />
                    </Button>
                    <span className="num text-xs">{zoom * 100}%</span>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("review.larger")}
                        onClick={() => setZoom(zoom + 0.5)}
                        disabled={zoom >= 4}
                    >
                        <Plus />
                    </Button>
                </div>
            </div>
            <div
                className={cn(
                    "grid min-h-0 gap-4 overflow-auto",
                    change && "md:grid-cols-[minmax(0,1fr)_260px]",
                )}
            >
                <div
                    className={cn(
                        "min-h-36 max-h-[var(--photo-height)] overflow-auto rounded-xl border bg-surface-2",
                        change
                            ? "[--photo-height:37dvh] md:[--photo-height:60dvh]"
                            : "[--photo-height:65dvh]",
                    )}
                >
                    <div className="flex min-h-full items-center">
                        <div
                            className="relative mx-auto shrink-0"
                            style={{
                                width:
                                    "min(" +
                                    zoom * 100 +
                                    "%, calc(var(--photo-height) * " +
                                    ratio * zoom +
                                    "))",
                            }}
                        >
                            <img
                                src={url}
                                alt={name}
                                draggable={false}
                                onLoad={(e) =>
                                    setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)
                                }
                                className="block h-auto w-full select-none"
                            />
                            <svg
                                viewBox="0 0 1000 1000"
                                preserveAspectRatio="none"
                                className={cn(
                                    "@container absolute inset-0 size-full",
                                    change &&
                                        tool !== "erase" &&
                                        tool !== "pan" &&
                                        "touch-none cursor-crosshair",
                                    tool === "pan" && "cursor-grab active:cursor-grabbing",
                                )}
                                onPointerDown={(e) => {
                                    if (tool === "pan" && e.pointerType === "mouse")
                                        e.currentTarget.setPointerCapture(e.pointerId)
                                    else begin(e)
                                }}
                                onPointerMove={(e) => {
                                    if (
                                        tool === "pan" &&
                                        e.pointerType === "mouse" &&
                                        e.currentTarget.hasPointerCapture(e.pointerId)
                                    ) {
                                        e.currentTarget
                                            .closest(".overflow-auto")
                                            ?.scrollBy(-e.movementX, -e.movementY)
                                    } else draw(e)
                                }}
                                onPointerUp={(e) => draw(e, true)}
                                onPointerCancel={() => setStroke(undefined)}
                            >
                                <Shapes
                                    objects={stroke ? [...objects, stroke.mark] : objects}
                                    select={!change || tool === "erase" ? select : undefined}
                                />
                            </svg>
                            <PhotoPins objects={objects} active={active} select={select} editing={!!change} />
                        </div>
                    </div>
                </div>
                {change && (
                    <div className="flex min-h-0 flex-col gap-2 md:max-h-[60dvh] md:overflow-auto">
                        <h3 className="font-semibold">
                            {t("review.notes")} · {objects.length}
                        </h3>
                        {!objects.length && (
                            <p className="text-sm text-muted-foreground">{t("review.drawHint")}</p>
                        )}
                        {objects.map((mark, i) => (
                            <div
                                id={"annotation-" + mark.id}
                                key={mark.id || i}
                                className={cn(
                                    "space-y-2 rounded-xl border p-3",
                                    active === mark.id && "border-primary/60 bg-accent/30",
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <button
                                        type="button"
                                        className="flex cursor-pointer items-center gap-2 font-medium"
                                        onClick={() => {
                                            setActive(mark.id)
                                            document.getElementById("pin-" + mark.id)?.scrollIntoView({
                                                block: "nearest",
                                                inline: "nearest",
                                            })
                                        }}
                                    >
                                        <span
                                            className="size-2.5 rounded-full"
                                            style={{ backgroundColor: mark.color }}
                                        />
                                        {t("review.mark", { n: i + 1 })}
                                    </button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-label={t("practice.delete")}
                                        onClick={() => remove(mark.id)}
                                    >
                                        <Trash2 />
                                    </Button>
                                </div>
                                <Textarea
                                    rows={2}
                                    placeholder={t("review.explain")}
                                    aria-label={t("review.explain") + " " + (i + 1)}
                                    value={mark.comment}
                                    onFocus={() => setActive(mark.id)}
                                    onChange={(e) => {
                                        setFuture([])
                                        change(
                                            objects.map((m) =>
                                                m === mark ? { ...m, comment: e.target.value } : m,
                                            ),
                                            true,
                                        )
                                    }}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>
            <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="text-xs text-muted-foreground" role="status">
                    {message}
                </span>
                <Button type="button" onClick={close}>
                    {t("review.done")}
                </Button>
            </div>
        </DialogContent>
    )
}
