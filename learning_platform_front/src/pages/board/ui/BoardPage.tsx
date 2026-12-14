import { useBoardSocket, type BoardItem } from "@/entities/board"
import { getRouteBoards, getRouteLesson, getRouteSchedule } from "@/app/router/routePaths"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData, getUsersShortInfo, useCanEdit, type UserShortInfo } from "@/entities/user"
import { cn } from "@/shared/lib/utils"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { Input } from "@/shared/ui/Input"
import { Separator } from "@/shared/ui/Separator"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/Tooltip"
import {
    Ban,
    ArrowLeft,
    BringToFront,
    ChevronsDown,
    ChevronsUp,
    Grid3x3,
    Grip,
    Frame,
    Image as ImageIcon,
    MousePointer2,
    PanelBottom,
    PanelLeft,
    PanelRight,
    Pencil,
    Redo2,
    Undo2,
    WifiOff,
    Loader2,
    SendToBack,
    Trash2,
    Type,
    type LucideIcon,
} from "lucide-react"
import { useLayoutEffect, useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { isLineTool, moveItem, nextZIndex, restack, roundItem, type BoardTool, type StackMove } from "../lib/items"
import { getFrames, toStorage, toWorld, type FramePoint } from "../lib/frames"
import { useBoardImageUpload } from "../lib/useBoardImageUpload"
import { BoardCanvas } from "./BoardCanvas"
import { BoardShapePicker } from "./BoardShapePicker"
import { isConnectionFigure } from "@/entities/board/model/figureTypes"

const tools: ({ id: BoardTool | "image"; icon: LucideIcon; key?: string } | { id: "lines" | "shapes" })[] = [
    { id: "select", icon: MousePointer2, key: "V" },
    { id: "pen", icon: Pencil, key: "P" },
    { id: "lines" },
    { id: "shapes" },
    { id: "text", icon: Type, key: "T" },
    { id: "image", icon: ImageIcon },
    { id: "frame", icon: Frame, key: "F" },
]

type ToolDock = "left" | "right" | "bottom"

const DOCK_KEY = "board-tool-dock"

const strokePalette = [
    "#111827", "#6b7280", "#ffffff",
    "#ef4444", "#f97316", "#eab308",
    "#22c55e", "#14b8a6", "#0d99ff",
    "#6366f1", "#a855f7", "#ec4899",
]

const fillPalette = ["transparent", ...strokePalette]

const dockOrder: ToolDock[] = ["left", "right", "bottom"]

const dockIcon: Record<ToolDock, LucideIcon> = {
    left: PanelLeft,
    right: PanelRight,
    bottom: PanelBottom,
}

type BoardBackground = "dots" | "grid" | "none"

const BACKGROUND_KEY = "board-background"
const backgroundOrder: BoardBackground[] = ["dots", "grid", "none"]

const backgroundIcon: Record<BoardBackground, LucideIcon> = {
    dots: Grip,
    grid: Grid3x3,
    none: Ban,
}

const stackActions: { id: StackMove; icon: LucideIcon; shortcut: string }[] = [
    { id: "back", icon: SendToBack, shortcut: "⌘[" },
    { id: "backward", icon: ChevronsDown, shortcut: "[" },
    { id: "forward", icon: ChevronsUp, shortcut: "]" },
    { id: "front", icon: BringToFront, shortcut: "⌘]" },
]

const toolByKey: Record<string, BoardTool> = {
    v: "select",
    l: "line",
    p: "pen",
    r: "rect",
    o: "ellipse",
    t: "text",
    f: "frame",
}

type HistoryOp = { type: "add" | "update"; item: BoardItem } | { type: "delete"; ids: string[] }
type HistoryEntry = { undo: HistoryOp[]; redo: HistoryOp[] }
const HISTORY_LIMIT = 100

export default function BoardPage() {
    const { boardId } = useParams()
    return <BoardSession key={boardId} boardId={Number(boardId)} />
}

function BoardSession({ boardId }: { boardId: number }) {
    const { t } = useTranslation()
    const boardReady = Number.isInteger(boardId) && boardId > 0
    const navigate = useNavigate()
    const canEdit = useCanEdit()
    const userData = useAppSelector(getUserFullData)
    const userId = userData?.user.userID ?? 0
    const { items, presenceIds, presenceSeen, hasSnapshot, send, status, reconnect } = useBoardSocket(boardReady ? boardId : 0)
    const [searchParams] = useSearchParams()
    const fromLesson = Number(searchParams.get("lesson")) || null
    useDocumentTitle(t("board.title", { defaultValue: t("tabs.board") }))
    // Retry the socket on its own while the connection is down.
    useEffect(() => {
        if (status !== "closed" || !boardReady) return
        const id = window.setTimeout(reconnect, 5000)
        return () => window.clearTimeout(id)
    }, [boardReady, reconnect, status])
    const [people, setPeople] = useState<UserShortInfo[] | null>(null)
    const [tool, setTool] = useState<BoardTool>("select")
    const [color, setColor] = useState("#111827")
    const [fill, setFill] = useState("#ffffff")
    const [text, setText] = useState(() => t("v2.board.defaultText"))
    const imageInputRef = useRef<HTMLInputElement>(null)
    const [selection, setSelectedIds] = useState<string[]>([])
    const undoStack = useRef<HistoryEntry[]>([])
    const redoStack = useRef<HistoryEntry[]>([])
    const [historyCounts, setHistoryCounts] = useState({ undo: 0, redo: 0 })
    const syncCounts = () => setHistoryCounts({ undo: undoStack.current.length, redo: redoStack.current.length })

    const record = useCallback((entry: HistoryEntry) => {
        undoStack.current = [...undoStack.current.slice(-HISTORY_LIMIT + 1), entry]
        redoStack.current = []
        syncCounts()
    }, [])

    const applyOps = useCallback((ops: HistoryOp[]) => {
        let ok = true
        for (const op of ops) {
            const sent = op.type === "delete"
                ? send({ envelope: { type: "delete", board_id: boardId, version: 0 }, object_ids: op.ids })
                : send({ envelope: { type: op.type, board_id: boardId, version: 0 }, item: roundItem(op.item) })
            ok = ok && sent
        }
        return ok
    }, [boardId, send])

    const undo = useCallback(() => {
        const entry = undoStack.current[undoStack.current.length - 1]
        if (!entry || !applyOps(entry.undo)) return
        undoStack.current = undoStack.current.slice(0, -1)
        redoStack.current = [...redoStack.current, entry]
        setSelectedIds([])
        syncCounts()
    }, [applyOps])

    const redo = useCallback(() => {
        const entry = redoStack.current[redoStack.current.length - 1]
        if (!entry || !applyOps(entry.redo)) return
        redoStack.current = redoStack.current.slice(0, -1)
        undoStack.current = [...undoStack.current, entry]
        syncCounts()
    }, [applyOps])

    const [dock, setDock] = useState<ToolDock>(() => readDock())
    const [background, setBackground] = useState<BoardBackground>(() => readBackground())
    const selectedIds = selection.filter(id => items.some(item => item.object_id === id))
    const selectedIdsRef = useRef(selectedIds)
    const itemsRef = useRef(items)
    useLayoutEffect(() => {
        selectedIdsRef.current = selectedIds
        itemsRef.current = items
    }, [selectedIds, items])
    const selectedItems = items.filter((item) => selectedIds.includes(item.object_id))
    const selected = selectedItems.length === 1 ? selectedItems[0] : undefined


    useEffect(() => {
        if (boardReady) return
        navigate(canEdit ? getRouteBoards() : getRouteSchedule(), { replace: true })
    }, [boardReady, canEdit, navigate])

    useEffect(() => {
        const ids = presenceIds
        if (!presenceSeen || !ids.length) return
        const requested = userId > 0 && !ids.includes(userId) ? [...ids, userId] : ids
        let active = true
        getUsersShortInfo(requested)
            .then((users) => {
                if (!active) return
                const allowed = new Set(ids)
                setPeople(users.filter((user) => allowed.has(user.id)))
            })
            .catch(() => undefined)
        return () => { active = false }
    }, [presenceIds, presenceSeen, userId])

    const sendItem = (type: "add" | "update", item: BoardItem, point?: FramePoint) => {
        const previous = itemsRef.current.find((existing) => existing.object_id === item.object_id)
        const stored = toStorage(item, itemsRef.current, point)
        const stamped = type === "add" ? { ...stored, z_index: nextZIndex(itemsRef.current) } : stored
        const children = previous?.type === "FRAME" && (previous.left !== stamped.left || previous.top !== stamped.top)
            ? itemsRef.current.filter(child => child.frame_id === item.object_id)
            : []
        const shifted = previous ? children.map(child => moveItem(child, previous.left - stamped.left, previous.top - stamped.top)) : []
        const changes: HistoryOp[] = [{ type, item: stamped }, ...shifted.map(child => ({ type: "update" as const, item: child }))]
        const ok = applyOps(changes)
        if (ok && type === "add") {
            setSelectedIds([item.object_id])
            if (item.type === "FRAME") setTool("select")
            record({ undo: [{ type: "delete", ids: [item.object_id] }], redo: [{ type: "add", item: stamped }] })
        }
        if (ok && type === "update" && previous) {
            record({
                undo: [{ type: "update", item: previous }, ...children.map(child => ({ type: "update" as const, item: child }))],
                redo: changes,
            })
        }
        return ok
    }

    const moveItems = (next: BoardItem[], point: FramePoint) => {
        const previous = itemsRef.current
        const movingIds = new Set(next.map(item => item.object_id))
        const available = previous.filter(item => item.type !== "FRAME" || !movingIds.has(item.object_id))
        const updated = next.map(item => {
            const stored = toStorage(item, available, point)
            return { type: "update" as const, item: stored }
        })
        if (applyOps(updated)) {
            record({ undo: previous.filter(item => movingIds.has(item.object_id)).map(item => ({ type: "update", item })), redo: updated })
        }
    }

    const addItems = useCallback((next: BoardItem[], selectAdded = true) => {
        const ids: string[] = []
        const added: BoardItem[] = []
        const available = [...itemsRef.current]
        const newFrames = getFrames(next)
        let zIndex = nextZIndex(itemsRef.current)
        for (const item of next) {
            const point = item.frame_id && newFrames.has(item.frame_id) ? undefined : { x: item.left + item.width / 2, y: item.top + item.height / 2 }
            const stamped = { ...toStorage(item, available, point), z_index: zIndex }
            const ok = send({
                envelope: { type: "add", board_id: boardId, version: 0 },
                item: roundItem(stamped),
            })
            if (!ok) continue
            ids.push(item.object_id)
            added.push(stamped)
            available.push(stamped)
            zIndex++
        }
        if (ids.length) {
            if (selectAdded) setSelectedIds(ids)
            record({ undo: [{ type: "delete", ids }], redo: added.map((item) => ({ type: "add" as const, item })) })
        }
        return ids
    }, [boardId, record, send])

    const { uploadImages, isUploading, isWaitingToSend } = useBoardImageUpload(
        boardId,
        userId,
        status === "open" && hasSnapshot,
        addItems,
    )

    const remove = useCallback((objectIds: string[]) => {
        if (!objectIds.length) return
        const selected = new Set(objectIds)
        const removed = itemsRef.current.filter(item => selected.has(item.object_id) || (item.frame_id && selected.has(item.frame_id)))
        const changes: HistoryOp[] = [{ type: "delete", ids: objectIds }]
        const ok = applyOps(changes)
        if (ok) {
            setSelectedIds([])
            record({
                undo: [
                    ...[...removed].sort((a, b) => Number(b.type === "FRAME") - Number(a.type === "FRAME")).map(item => ({ type: "add" as const, item })),
                ],
                redo: changes,
            })
        }
    }, [applyOps, record])

    const paintSelected = (patch: Partial<BoardItem>) => {
        const frames = getFrames(items)
        selectedItems.forEach((item) => sendItem("update", { ...toWorld(item, frames), ...patch }))
    }

    const arrange = useCallback((move: StackMove) => {
        const ids = selectedIdsRef.current
        if (!ids.length) return
        const parents = new Set(itemsRef.current.filter(item => ids.includes(item.object_id)).map(item => item.frame_id))
        const changed = [...parents].flatMap(parent => restack(itemsRef.current.filter(item => item.frame_id === parent), ids, move))
        const before = changed
            .map((item) => itemsRef.current.find((existing) => existing.object_id === item.object_id))
            .filter((item): item is BoardItem => Boolean(item))
        changed.forEach((item) => {
            send({
                envelope: { type: "update", board_id: boardId, version: 0 },
                item: roundItem(item),
            })
        })
        if (changed.length) {
            record({
                undo: before.map((item) => ({ type: "update" as const, item })),
                redo: changed.map((item) => ({ type: "update" as const, item })),
            })
        }
    }, [send, boardId, record])

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target
            if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
                event.preventDefault()
                if (event.shiftKey) redo()
                else undo()
                return
            }
            if (event.ctrlKey && event.key.toLowerCase() === "y") {
                event.preventDefault()
                redo()
                return
            }
            const nextTool = toolByKey[event.key.toLowerCase()]
            if (nextTool && !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) {
                if (nextTool !== "select") setSelectedIds([])
                setTool(nextTool)
                return
            }
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a") {
                event.preventDefault()
                setTool("select")
                setSelectedIds(itemsRef.current.map((item) => item.object_id))
                return
            }
            if (event.code === "BracketRight" || event.code === "BracketLeft") {
                if (!selectedIdsRef.current.length) return
                event.preventDefault()
                const forward = event.code === "BracketRight"
                const far = event.metaKey || event.ctrlKey
                arrange(far ? (forward ? "front" : "back") : (forward ? "forward" : "backward"))
                return
            }
            if (event.key !== "Delete" && event.key !== "Backspace") return
            const ids = selectedIdsRef.current
            if (!ids.length) return
            event.preventDefault()
            remove(ids)
        }

        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [remove, arrange, undo, redo])

    const placeDock = (next: ToolDock) => {
        setDock(next)
        window.localStorage.setItem(DOCK_KEY, next)
    }

    const tooltipSide = dock === "bottom" ? "top" : dock === "right" ? "left" : "right"
    const DockIcon = dockIcon[dock]
    const BackgroundIcon = backgroundIcon[background]

    const cycleBackground = () => {
        const next = backgroundOrder[(backgroundOrder.indexOf(background) + 1) % backgroundOrder.length]
        setBackground(next)
        window.localStorage.setItem(BACKGROUND_KEY, next)
    }

    const selfPerson: UserShortInfo | null = userId > 0
        ? {
            id: userId,
            name: userData?.userInfo.name ?? "",
            surname: userData?.userInfo.surname ?? "",
        }
        : null
    const shownPeople = presenceSeen ? (people ?? []).filter(person => presenceIds.includes(person.id)) : (selfPerson ? [selfPerson] : [])

    const showText = tool === "text" || selected?.type === "TEXT"
    const showFill = selectedItems.length
        ? selectedItems.every((item) => item.type === "FRAME" || (item.type === "FIGURE" && !isConnectionFigure(item.figure_type)))
        : !isLineTool(tool) && tool !== "pen" && tool !== "text"

    if (!boardReady) return null

    return (
            <div className="absolute inset-0">
                <BoardCanvas
                    items={items}
                    tool={tool}
                    authorId={userId}
                    color={selected?.color || color}
                    fill={selected?.fill || fill}
                    text={text}
                    selectedIds={selectedIds}
                    onSelect={setSelectedIds}
                    onAdd={(item, point) => sendItem("add", item, point)}
                    onAddItems={addItems}
                    imageInputRef={imageInputRef}
                    onUploadImages={uploadImages}
                    onUpdate={(item) => sendItem("update", item)}
                    onMoveItems={moveItems}
                    onDeselect={() => {
                        setSelectedIds([])
                        setTool("select")
                    }}
                    background={background}
                    textEditLabel={t("v2.board.editText")}
                    frameTitle={t("board.frameTitle")}
                    frameTitleLabel={t("board.frameTitleLabel")}
                />

                <div className="pointer-events-none absolute inset-x-0 top-0 z-20 p-3">
                    <div className="pointer-events-auto flex w-max items-center gap-2">
                        <Link
                            to={fromLesson ? getRouteLesson(fromLesson) : canEdit ? getRouteBoards() : getRouteSchedule()}
                            className="flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm shadow-lg hover:bg-accent"
                        >
                            <ArrowLeft className="size-4" />
                            {fromLesson ? t("v2.board.backToLesson") : t("board.back")}
                        </Link>
                        <div className="flex h-10 items-center rounded-xl border border-border bg-background px-1 shadow-lg">
                            <Tooltip>
                                <TooltipTrigger
                                    type="button"
                                    aria-label={t("v2.board.undo")}
                                    disabled={historyCounts.undo === 0}
                                    onClick={undo}
                                    className="flex size-8 items-center justify-center rounded-lg hover:bg-accent disabled:opacity-40"
                                >
                                    <Undo2 className="size-4" />
                                </TooltipTrigger>
                                <TooltipContent side="bottom" sideOffset={8}>{t("v2.board.undo")} · ⌘Z</TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger
                                    type="button"
                                    aria-label={t("v2.board.redo")}
                                    disabled={historyCounts.redo === 0}
                                    onClick={redo}
                                    className="flex size-8 items-center justify-center rounded-lg hover:bg-accent disabled:opacity-40"
                                >
                                    <Redo2 className="size-4" />
                                </TooltipTrigger>
                                <TooltipContent side="bottom" sideOffset={8}>{t("v2.board.redo")} · ⇧⌘Z</TooltipContent>
                            </Tooltip>
                        </div>
                    </div>
                    {status !== "open" && (
                        <div
                            role="status"
                            className="pointer-events-auto absolute top-16 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-xl bg-[var(--status-warn-bg)] px-4 py-2 text-sm font-medium text-[var(--status-warn-fg)] shadow-lg"
                        >
                            {status === "connecting"
                                ? <><Loader2 className="size-4 animate-spin" />{t("v2.board.connecting")}</>
                                : <>
                                    <WifiOff className="size-4" />
                                    {t("v2.board.offline")}
                                    <button type="button" onClick={reconnect} className="rounded-md border border-current/30 px-2 py-1 text-xs font-semibold hover:bg-background/40">
                                        {t("v2.board.reconnect")}
                                    </button>
                                </>}
                        </div>
                    )}
                    {(isUploading || isWaitingToSend) && (
                        <div
                            role="status"
                            className={cn(
                                "absolute left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm shadow-lg",
                                status === "open" ? "top-16" : "top-28",
                            )}
                        >
                            <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
                            {t(isUploading ? "board.imageUpload.uploading" : "board.imageUpload.waiting")}
                        </div>
                    )}
                    <BoardPeople people={shownPeople} selfId={userId} youLabel={t("board.you")} />

                    {selectedIds.length > 0 && (
                        <div className="pointer-events-auto absolute top-3 left-1/2 flex h-10 -translate-x-1/2 items-center gap-0.5 rounded-xl border border-border bg-background px-1 shadow-lg">
                            {stackActions.map((action, index) => {
                                const Icon = action.icon
                                return (
                                    <span key={action.id} className="flex items-center">
                                        {index === 2 && <span className="mx-0.5 h-5 w-px bg-border" />}
                                        <Tooltip>
                                            <TooltipTrigger
                                                type="button"
                                                aria-label={t(`board.stack.${action.id}`)}
                                                onClick={() => arrange(action.id)}
                                                className="flex size-8 items-center justify-center rounded-lg text-foreground hover:bg-accent"
                                            >
                                                <Icon className="size-4" />
                                            </TooltipTrigger>
                                            <TooltipContent side="bottom" sideOffset={8}>
                                                {t(`board.stack.${action.id}`)}
                                                {` · ${action.shortcut}`}
                                            </TooltipContent>
                                        </Tooltip>
                                    </span>
                                )
                            })}
                        </div>
                    )}

                </div>

                <div className={cn(
                    "absolute z-20",
                    dock === "left" && "top-1/2 left-3 -translate-y-1/2",
                    dock === "right" && "top-1/2 right-3 -translate-y-1/2",
                    dock === "bottom" && "bottom-4 left-1/2 -translate-x-1/2",
                )}>
                    {dock === "bottom" && (
                        <div className="absolute top-1/2 right-full mr-2 -translate-y-1/2">
                        <ColorDock
                            side="top"
                            showFill={showFill}
                            showText={showText}
                            strokeLabel={t("board.stroke")}
                            fillLabel={t("board.fill")}
                            textPlaceholder={t("board.text")}
                            stroke={selected?.color || color}
                            fill={selected?.fill || fill}
                            textValue={selected?.type === "TEXT" ? selected.text || "" : text}
                            onStroke={(next) => {
                                setColor(next)
                                paintSelected({ color: next })
                            }}
                            onFill={(next) => {
                                setFill(next)
                                paintSelected({ fill: next })
                            }}
                            onText={(next) => {
                                if (selected?.type === "TEXT") paintSelected({ text: next })
                                else setText(next)
                            }}
                        />
                        </div>
                    )}
                <aside className={cn(
                    "flex gap-1 rounded-xl border border-border bg-background p-1.5 shadow-lg",
                    dock === "bottom" ? "flex-row" : "flex-col",
                )}>
                    {tools.map((button) => {
                        if (!("icon" in button)) {
                            return <BoardShapePicker key={button.id} group={button.id} tool={tool} side={tooltipSide}
                                onTool={(next) => {
                                    setSelectedIds([])
                                    setTool(next)
                                }} />
                        }
                        const { id, icon: Icon, key } = button
                        const active = tool === id
                        return (
                            <Tooltip key={id}>
                                <TooltipTrigger
                                    type="button"
                                    aria-label={t(`board.tools.${id}`)}
                                    aria-pressed={id === "image" ? undefined : active}
                                    onClick={() => {
                                        if (id === "image") imageInputRef.current?.click()
                                        else setTool(id)
                                    }}
                                    className={cn(
                                        "flex size-9 items-center justify-center rounded-xl transition-colors",
                                        active
                                            ? "bg-[#0d99ff] text-white"
                                            : "text-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                                    )}
                                >
                                    <Icon className="size-4" />
                                </TooltipTrigger>
                                <TooltipContent side={tooltipSide} sideOffset={8}>
                                    {t(`board.tools.${id}`)}
                                    {key ? ` · ${key}` : ""}
                                </TooltipContent>
                            </Tooltip>
                        )
                    })}
                    <span className={cn("bg-border", dock === "bottom" ? "mx-0.5 my-1.5 w-px self-stretch" : "mx-1.5 my-0.5 h-px")} />
                    <Tooltip>
                        <TooltipTrigger
                            type="button"
                            aria-label={t("board.delete")}
                            disabled={!selectedIds.length}
                            onClick={() => remove(selectedIds)}
                            className="flex size-9 items-center justify-center rounded-xl text-foreground hover:bg-destructive/10 hover:text-destructive disabled:pointer-events-none disabled:opacity-30"
                        >
                            <Trash2 className="size-4" />
                        </TooltipTrigger>
                        <TooltipContent side={tooltipSide} sideOffset={8}>
                            {t("board.delete")}
                        </TooltipContent>
                    </Tooltip>
                    <span className={cn("bg-border", dock === "bottom" ? "mx-0.5 my-1.5 w-px self-stretch" : "mx-1.5 my-0.5 h-px")} />
                    <Tooltip>
                        <TooltipTrigger
                            type="button"
                            aria-label={t(`board.dock.${dock}`)}
                            onClick={() => placeDock(dockOrder[(dockOrder.indexOf(dock) + 1) % dockOrder.length])}
                            className="flex size-9 items-center justify-center rounded-xl text-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        >
                            <DockIcon className="size-4" />
                        </TooltipTrigger>
                        <TooltipContent side={tooltipSide} sideOffset={8}>
                            {t(`board.dock.${dock}`)}
                        </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                        <TooltipTrigger
                            type="button"
                            aria-label={t(`board.background.${background}`)}
                            onClick={cycleBackground}
                            className="flex size-9 items-center justify-center rounded-xl text-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                        >
                            <BackgroundIcon className="size-4" />
                        </TooltipTrigger>
                        <TooltipContent side={tooltipSide} sideOffset={8}>
                            {t(`board.background.${background}`)}
                        </TooltipContent>
                    </Tooltip>
                </aside>
                    {dock !== "bottom" && (
                        <div className={cn("absolute top-full mt-2", dock === "left" ? "left-0" : "right-0")}>
                        <ColorDock
                            side={dock === "left" ? "right" : "left"}
                            showFill={showFill}
                            showText={showText}
                            strokeLabel={t("board.stroke")}
                            fillLabel={t("board.fill")}
                            textPlaceholder={t("board.text")}
                            stroke={selected?.color || color}
                            fill={selected?.fill || fill}
                            textValue={selected?.type === "TEXT" ? selected.text || "" : text}
                            onStroke={(next) => {
                                setColor(next)
                                paintSelected({ color: next })
                            }}
                            onFill={(next) => {
                                setFill(next)
                                paintSelected({ fill: next })
                            }}
                            onText={(next) => {
                                if (selected?.type === "TEXT") paintSelected({ text: next })
                                else setText(next)
                            }}
                        />
                        </div>
                    )}
                </div>
            </div>
    )
}

function BoardPeople({
    people,
    selfId,
    youLabel,
}: {
    people: UserShortInfo[]
    selfId: number
    youLabel: string
}) {
    if (people.length === 0) return null

    return (
        <div className="pointer-events-auto absolute top-3 right-3 flex max-h-52 w-max flex-col overflow-y-auto rounded-xl border border-border bg-background py-1 shadow-lg">
            {people.map((person) => {
                const name = [person.name, person.surname].map((part) => part.trim()).filter(Boolean).join(" ")
                const initials = `${person.name?.[0] ?? ""}${person.surname?.[0] ?? ""}`.toUpperCase() || "?"
                return (
                    <div key={person.id} className="flex h-10 items-center gap-2 px-4">
                        <Avatar size="sm" className="shrink-0">
                            <AvatarFallback className="text-[10px] font-medium">{initials}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium whitespace-nowrap">{name || String(person.id)}</span>
                        {person.id === selfId && (
                            <span className="ml-2 flex items-center gap-3">
                                <span className="flex h-4 items-center">
                                    <Separator orientation="vertical" />
                                </span>
                                <span className="text-xs text-muted-foreground">{youLabel}</span>
                            </span>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

function ColorDock({
    side,
    showFill,
    showText,
    strokeLabel,
    fillLabel,
    textPlaceholder,
    stroke,
    fill,
    textValue,
    onStroke,
    onFill,
    onText,
}: {
    side: "top" | "right" | "left"
    showFill: boolean
    showText: boolean
    strokeLabel: string
    fillLabel: string
    textPlaceholder: string
    stroke: string
    fill: string
    textValue: string
    onStroke: (value: string) => void
    onFill: (value: string) => void
    onText: (value: string) => void
}) {
    const vertical = side !== "top"

    return (
        <div className={cn(
            "flex rounded-xl border border-border bg-background p-1.5 shadow-lg",
            vertical ? "flex-col items-center gap-1" : "flex-row items-center gap-1",
        )}>
            <ColorPicker label={strokeLabel} value={stroke} colors={strokePalette} side={side} onChange={onStroke} />
            {showFill && (
                <ColorPicker label={fillLabel} value={fill} colors={fillPalette} side={side} onChange={onFill} />
            )}
            {showText && (
                <Input
                    value={textValue}
                    onChange={(event) => onText(event.target.value)}
                    placeholder={textPlaceholder}
                    className="h-8 w-36"
                />
            )}
        </div>
    )
}

function ColorPicker({
    label,
    value,
    colors,
    side,
    onChange,
}: {
    label: string
    value: string
    colors: string[]
    side: "top" | "right" | "left"
    onChange: (value: string) => void
}) {
    const { t } = useTranslation()
    const [hex, setHex] = useState(value === "transparent" ? "" : value)

    const applyHex = () => {
        const next = parseHex(hex)
        if (!next) {
            setHex(value)
            return
        }
        setHex(next)
        onChange(next)
    }

    return (
        <Popover onOpenChange={(open) => { if (open) setHex(value === "transparent" ? "" : value) }}>
            <PopoverTrigger
                type="button"
                aria-label={label}
                className="flex size-8 items-center justify-center rounded-full hover:bg-accent"
            >
                <ColorSwatch color={value} />
            </PopoverTrigger>
            <PopoverContent side={side} align="center" sideOffset={8} className="w-auto gap-2 p-2.5">
                <div className="text-xs font-medium">{label}</div>
                <div className="grid grid-cols-6 gap-1.5">
                    {colors.map((color) => {
                        const active = color.toLowerCase() === value.toLowerCase()
                        return (
                            <button
                                key={color}
                                type="button"
                                aria-label={color}
                                onClick={() => {
                                    setHex(color === "transparent" ? "" : color)
                                    onChange(color)
                                }}
                                className="flex size-6 items-center justify-center"
                            >
                                <ColorSwatch color={color} active={active} />
                            </button>
                        )
                    })}
                </div>
                <div className="flex items-center gap-1.5">
                    <label className="relative size-7 shrink-0 cursor-pointer overflow-hidden rounded-full border border-black/10">
                        <span
                            className="absolute inset-0"
                            style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}
                        />
                        <input
                            type="color"
                            aria-label={t("board.customColor")}
                            value={normalizeColor(value)}
                            onChange={(event) => {
                                setHex(event.target.value)
                                onChange(event.target.value)
                            }}
                            className="absolute inset-0 cursor-pointer opacity-0"
                        />
                    </label>
                    <Input
                        value={hex}
                        onChange={(event) => setHex(event.target.value)}
                        onBlur={applyHex}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") applyHex()
                        }}
                        className="h-8 w-28 font-mono text-xs uppercase"
                    />
                </div>
            </PopoverContent>
        </Popover>
    )
}

function ColorSwatch({ color, active = false }: { color: string; active?: boolean }) {
    const empty = !color || color === "transparent"
    return (
        <span
            className="block size-6 shrink-0 rounded-full border border-black/15 bg-white"
            style={{
                backgroundColor: empty ? undefined : color,
                backgroundImage: empty
                    ? "linear-gradient(135deg, transparent 46%, #bdbdbd 46% 54%, transparent 54%)"
                    : undefined,
                boxShadow: active ? "inset 0 0 0 1.5px #fff, 0 0 0 1.5px #0d99ff" : undefined,
            }}
        />
    )
}

function readBackground(): BoardBackground {
    const saved = window.localStorage.getItem(BACKGROUND_KEY)
    if (saved === "dots" || saved === "grid" || saved === "none") return saved
    return "dots"
}

function readDock(): ToolDock {
    const saved = window.localStorage.getItem(DOCK_KEY)
    if (saved === "left" || saved === "right" || saved === "bottom") return saved
    return "left"
}

function parseHex(value: string) {
    const raw = value.trim()
    if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase()
    if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
        const [hash, r, g, b] = raw
        return `${hash}${r}${r}${g}${g}${b}${b}`.toLowerCase()
    }
    return null
}

function normalizeColor(value: string) {
    return parseHex(value) ?? "#111827"
}
