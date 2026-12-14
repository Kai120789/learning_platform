import { useState } from "react"
import { useTranslation } from "react-i18next"
import { ArrowRight, Box } from "lucide-react"
import { connectionFigures, shapeGroups, type FigureType } from "@/entities/board/model/figureTypes"
import { cn } from "@/shared/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"
import type { BoardTool } from "../lib/items"
import { shapePaths } from "../lib/shapePaths"

const categories = Object.keys(shapeGroups) as (keyof typeof shapeGroups)[]
const lineChoices = ["LINE", ...connectionFigures] as const

const lineIcons = {
    LINE: "M 10 80 L 90 20",
    ARROW: "M 10 80 L 90 20 M 66 21 L 90 20 L 83 44",
    DOUBLE_ARROW: "M 10 80 L 90 20 M 66 21 L 90 20 L 83 44 M 17 56 L 10 80 L 34 79",
    ELBOW_ARROW: "M 10 80 H 48 V 20 H 90 M 74 7 L 90 20 L 74 33",
    CURVED_ARROW: "M 12 83 Q 12 25 86 25 M 67 9 L 86 25 L 67 41",
}

type Choice = FigureType | "LINE"

function ToolIcon({ id, compact = false }: { id: Choice; compact?: boolean }) {
    const line = lineIcons[id as keyof typeof lineIcons]
    const shape = shapePaths[id as keyof typeof shapePaths]
    return (
        <svg viewBox="0 0 100 100" className={cn("shrink-0", compact ? "size-4" : "size-5")} fill="none" stroke="currentColor"
            strokeWidth={id === "CURVED_ARROW" ? 7 : 5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {id === "COORDINATE_GRID" ? <>
                <path d="M 12 21 H 79 V 88 H 12 Z M 34 21 V 88 M 57 21 V 88 M 12 43 H 79 M 12 65 H 79" opacity={0.45} />
                <path d="M 6 65 H 93 M 84 57 L 93 65 L 84 73 M 34 94 V 7 M 26 16 L 34 7 L 42 16" />
            </> : id === "NUMBER_LINE" ? <>
                <path d="M 7 50 H 94 M 80 37 L 94 50 L 80 63 M 23 43 V 57 M 43 37 V 63 M 63 43 V 57" strokeWidth={7} />
                <circle cx={43} cy={50} r={5} fill="currentColor" stroke="none" />
            </> : line ? <path d={line} /> : <>
                {shape?.outline && <path d={id === "RECT" ? "M 6 24 H 94 V 76 H 6 Z" : shape.outline} />}
                {shape?.details && <path d={shape.details} />}
                {shape?.hidden && <path d={shape.hidden} strokeDasharray="9 7" />}
            </>}
        </svg>
    )
}

export function BoardShapePicker({ group, tool, onTool, side }: {
    group: "lines" | "shapes";
    tool: BoardTool;
    onTool: (tool: BoardTool) => void;
    side: "top" | "left" | "right";
}) {
    const [open, setOpen] = useState(false)
    const [category, setCategory] = useState<keyof typeof shapeGroups>("basic")
    const { t } = useTranslation()
    const isLines = group === "lines"
    const activeCategory = categories.find(key => shapeGroups[key].some(id => id.toLowerCase() === tool))
    const active = (isLines ? lineChoices : activeCategory ? shapeGroups[activeCategory] : [])
        .find(id => id.toLowerCase() === tool)
    const choices: readonly Choice[] = isLines ? lineChoices : shapeGroups[category]
    const GroupIcon = group === "lines" ? ArrowRight : Box
    const label = t(`board.catalog.${group}`)
    return (
        <Popover open={open} onOpenChange={(next) => {
            if (next && !isLines && activeCategory) setCategory(activeCategory)
            setOpen(next)
        }}>
            <PopoverTrigger
                type="button" aria-label={label} title={label}
                className={cn("flex size-9 items-center justify-center rounded-xl transition-colors",
                    active ? "bg-[#0d99ff] text-white" : "text-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}
            >
                {active ? <ToolIcon id={active} compact /> : <GroupIcon className="size-4" aria-hidden />}
            </PopoverTrigger>
            <PopoverContent side={side} sideOffset={10}
                className="max-h-[min(64dvh,26rem)] w-[min(21rem,calc(100vw_-_5rem))] overflow-hidden"
                aria-label={label}>
                {!isLines && (
                    <div role="group" aria-label={label} className="grid shrink-0 grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                        {categories.map(key => (
                            <button key={key} type="button" aria-pressed={category === key}
                                onClick={() => setCategory(key)}
                                className={cn("min-h-8 rounded-md px-1 text-xs font-medium",
                                    category === key ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}>
                                {t(`board.catalog.${key}`)}
                            </button>
                        ))}
                    </div>
                )}
                <div key={isLines ? group : category} className="grid min-h-0 grid-cols-2 gap-1 overflow-y-auto">
                    {choices.map(id => (
                        <button key={id} type="button" aria-pressed={id === active}
                            className={cn("flex min-h-9 items-center gap-2 rounded-md p-1.5 text-left text-xs transition-colors",
                                id === active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground")}
                            onClick={() => {
                                onTool(id.toLowerCase() as BoardTool)
                                setOpen(false)
                            }}>
                            <ToolIcon id={id} />
                            <span>{t(`board.catalog.options.${id}`)}</span>
                        </button>
                    ))}
                </div>
            </PopoverContent>
        </Popover>
    )
}
