import { useState, type PointerEvent, type ReactNode } from "react"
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
} from "lucide-react"
import type { Annotation } from "@/entities/practice/api"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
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
const tools = { pencil: Pencil, rectangle: Square, ellipse: Circle, erase: Eraser, pan: Hand }

function Shapes({
    objects,
    active,
    select,
}: {
    objects: Annotation[]
    active?: string
    select?: (id: string) => void
}) {
    return objects.map((m, i) => {
        const x = m.x * 1000,
            y = m.y * 1000,
            w = m.width * 1000,
            h = m.height * 1000
        const props = {
            stroke: colors.includes(m.color) ? m.color : colors[0],
            fill: "none",
            strokeWidth: active === m.id ? 4 : 2.5,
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

export function ReviewPhoto({ link, ...props }: PhotoProps & { link: ReactNode }) {
    const { name, url, objects, change } = props
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    const [failed, setFailed] = useState(false)
    const [active, setActive] = useState<string>()
    function show(id?: string) {
        setActive(id)
        setOpen(true)
    }
    if (failed) return (
        <div className="space-y-1 text-sm">
            {link}
            <p className="text-muted-foreground">{t("practice.previewFailed")}</p>
        </div>
    )

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                {link}
                <Button type="button" variant="outline" size="sm" onClick={() => show()}>
                    {change ? <Pencil /> : <Expand />}
                    {t(change ? "review.annotate" : "review.view")}
                </Button>
            </div>
            <button
                type="button"
                className="relative mx-auto block w-fit max-w-full cursor-zoom-in overflow-hidden rounded-lg border"
                onClick={() => show()}
            >
                <img
                    className="block h-auto w-auto max-w-full"
                    loading="lazy"
                    src={url}
                    alt={name}
                    onError={() => setFailed(true)}
                />
                <svg
                    className="absolute inset-0 size-full"
                    viewBox="0 0 1000 1000"
                    preserveAspectRatio="none"
                    aria-hidden
                >
                    <Shapes objects={objects} />
                </svg>
            </button>
            {objects.map(
                (mark, i) =>
                    mark.comment && (
                        <button
                            type="button"
                            key={mark.id || i}
                            onClick={() => show(mark.id)}
                            className="flex items-start gap-2 text-left text-sm hover:underline"
                        >
                            <span
                                className="grid size-5 shrink-0 place-items-center rounded-full text-xs font-medium text-white"
                                style={{ backgroundColor: mark.color }}
                            >
                                {i + 1}
                            </span>
                            <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                                {mark.comment}
                            </span>
                        </button>
                    ),
            )}
            <Dialog open={open} onOpenChange={setOpen}>
                {open && <PhotoDialog {...props} initial={active} close={() => setOpen(false)} />}
            </Dialog>
        </div>
    )
}

function position(event: PointerEvent<SVGSVGElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect()
    const unit = (value: number) => Math.round(Math.max(0, Math.min(1, value)) * 10000) / 10000
    return [unit((event.clientX - rect.left) / rect.width), unit((event.clientY - rect.top) / rect.height)]
}

function PhotoDialog({
    url,
    name,
    objects,
    change,
    initial,
    close,
    message,
}: PhotoProps & { initial?: string; close: () => void }) {
    const { t } = useTranslation()
    const [tool, setTool] = useState<keyof typeof tools>("pencil")
    const [color, setColor] = useState(colors[0])
    const [ratio, setRatio] = useState(1)
    const [zoom, setZoom] = useState(1)
    const [active, setActive] = useState<string | undefined>(initial ?? objects[0]?.id)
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
        const next = { ...mark, x, y, width: Math.min(width, 1 - x), height: Math.min(height, 1 - y), points }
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
    function select(id: string) {
        if (tool === "erase" && change) {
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
            <div className="grid min-h-0 gap-4 overflow-auto md:grid-cols-[minmax(0,1fr)_260px]">
                <div className="min-h-36 max-h-[37dvh] overflow-auto rounded-xl border bg-surface-2 md:max-h-[60dvh]">
                    <div className="flex min-h-full items-center">
                        <div
                            className="relative mx-auto shrink-0 [--photo-height:37dvh] md:[--photo-height:60dvh]"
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
                                    "absolute inset-0 size-full",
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
                                    active={stroke?.mark.id ?? active}
                                    select={!change || tool === "erase" ? select : undefined}
                                />
                            </svg>
                            {objects.map((mark, i) => (
                                <button
                                    type="button"
                                    key={mark.id || i}
                                    id={"pin-" + mark.id}
                                    onClick={() => select(mark.id)}
                                    aria-label={t("review.mark", { n: i + 1 })}
                                    className={cn(
                                        "absolute grid size-6 cursor-pointer place-items-center rounded-full text-xs font-semibold text-white ring-2 ring-white",
                                        active === mark.id && "outline-2 outline-offset-2 outline-primary",
                                    )}
                                    style={{
                                        backgroundColor: mark.color,
                                        left: "clamp(0px, calc(" + mark.x * 100 + "% - 12px), 100% - 24px)",
                                        top: "clamp(0px, calc(" + mark.y * 100 + "% - 12px), 100% - 24px)",
                                    }}
                                >
                                    {i + 1}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="flex min-h-0 flex-col gap-2 md:max-h-[60dvh] md:overflow-auto">
                    <h3 className="font-semibold">
                        {t("review.notes")} · {objects.length}
                    </h3>
                    {!objects.length && (
                        <p className="text-sm text-muted-foreground">
                            {t(change ? "review.drawHint" : "review.empty")}
                        </p>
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
                                        document
                                            .getElementById("pin-" + mark.id)
                                            ?.scrollIntoView({ block: "nearest", inline: "nearest" })
                                    }}
                                >
                                    <span
                                        className="size-2.5 rounded-full"
                                        style={{ backgroundColor: mark.color }}
                                    />
                                    {t("review.mark", { n: i + 1 })}
                                </button>
                                {change && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        aria-label={t("practice.delete")}
                                        onClick={() => remove(mark.id)}
                                    >
                                        <Trash2 />
                                    </Button>
                                )}
                            </div>
                            {change ? (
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
                            ) : (
                                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{mark.comment}</p>
                            )}
                        </div>
                    ))}
                </div>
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
