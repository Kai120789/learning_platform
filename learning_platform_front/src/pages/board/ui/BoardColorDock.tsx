import { useEffect, useId, useState, type Dispatch, type ReactNode, type SetStateAction } from "react"
import { Star } from "lucide-react"
import { useTranslation } from "react-i18next"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/Tooltip"
import { colorPalettes, paletteKeys, parseHex, readColorPreferences, type ColorPreferences } from "../lib/colors"

type ColorSide = "top" | "right" | "left"
type ColorKind = "stroke" | "fill" | "text"

export function BoardColorDock({
    side, userId, editingSelection, showStroke, showFill, showTextColor,
    stroke, fill, textColor, textValue, onStroke, onFill, onTextColor, onText,
}: {
    side: ColorSide
    userId: number
    editingSelection: boolean
    showStroke: boolean
    showFill: boolean
    showTextColor: boolean
    stroke: string | null
    fill: string | null
    textColor: string | null
    textValue?: string
    onStroke: (value: string) => void
    onFill: (value: string) => void
    onTextColor: (value: string) => void
    onText: (value: string) => void
}) {
    const { t } = useTranslation()
    const storageKey = `board-color-preferences:${userId}`
    const [preferences, setPreferences] = useState(() => readColorPreferences(storageKey))
    useEffect(() => {
        try {
            window.localStorage.setItem(storageKey, JSON.stringify(preferences))
        } catch {
            // The palette remains usable when storage is disabled.
        }
    }, [preferences, storageKey])

    const scope = t(editingSelection ? "board.colors.selection" : "board.colors.drawing")
    const scopeDescription = t(editingSelection ? "board.colors.selectionHint" : "board.colors.drawingHint")
    const pickerProps = { side, scopeDescription, preferences, onPreferences: setPreferences, editingSelection }

    return (
        <div role="group" aria-label={scope} className={cn(
            "flex shrink-0 items-center gap-1",
            side === "top"
                ? "border-l border-border pl-1 max-[520px]:gap-0"
                : "flex-col border-t border-border pt-1",
        )}>
            {showStroke && <BoardColorPicker {...pickerProps} kind="stroke" value={stroke} onChange={onStroke} />}
            {showFill && <BoardColorPicker {...pickerProps} kind="fill" value={fill} onChange={onFill} />}
            {showTextColor && (
                <BoardColorPicker {...pickerProps} kind="text" value={textColor} onChange={onTextColor}>
                    {textValue !== undefined && (
                        <Input value={textValue} onChange={(event) => onText(event.target.value)}
                            aria-label={t("board.text")} placeholder={t("board.text")} className="h-8" />
                    )}
                </BoardColorPicker>
            )}
        </div>
    )
}

function BoardColorPicker({
    kind, value, side, scopeDescription, preferences, onPreferences, onChange, children, editingSelection,
}: {
    kind: ColorKind
    value: string | null
    side: ColorSide
    scopeDescription: string
    editingSelection: boolean
    preferences: ColorPreferences
    onPreferences: Dispatch<SetStateAction<ColorPreferences>>
    onChange: (value: string) => void
    children?: ReactNode
}) {
    const { t } = useTranslation()
    const hexId = useId()
    const currentHex = value === null ? "" : parseHex(value) ?? ""
    const [open, setOpen] = useState(false)
    const [hex, setHex] = useState(currentHex)
    const [invalid, setInvalid] = useState(false)
    const label = kind === "text" ? t("board.colors.text") : t(`board.${kind}`)
    const selected = currentHex || value
    const favorite = preferences.favorites.includes(currentHex)

    const applyColor = (color: string) => {
        if (color !== "transparent") {
            onPreferences(prev => ({ ...prev, recent: [color, ...prev.recent.filter(item => item !== color)].slice(0, 6) }))
        }
        if (color !== selected) onChange(color)
        setOpen(false)
    }

    const applyHex = () => {
        const parsed = parseHex(hex)
        if (!parsed) {
            setInvalid(true)
            return
        }
        applyColor(parsed)
    }

    const toggleFavorite = () => {
        if (!currentHex) return
        onPreferences(prev => ({
            ...prev,
            favorites: favorite
                ? prev.favorites.filter(item => item !== currentHex)
                : [currentHex, ...prev.favorites].slice(0, 6),
        }))
    }

    const swatches = (colors: readonly string[], groupLabel: string) => (
        <div role="group" aria-label={groupLabel} className="grid grid-cols-6 gap-1">
            {colors.map(color => (
                <button key={color} type="button" aria-label={color} title={color} aria-pressed={selected === color}
                    onClick={() => applyColor(color)}
                    className="flex aspect-square items-center justify-center rounded-md hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring">
                    <ColorSwatch value={color} active={selected === color} />
                </button>
            ))}
        </div>
    )

    return (
        <Popover open={open} onOpenChange={next => {
            if (next) {
                setHex(currentHex)
                setInvalid(false)
            }
            setOpen(next)
        }}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <PopoverTrigger type="button" aria-label={label}
                        className={cn(
                            "flex size-9 items-center justify-center rounded-xl hover:bg-sidebar-accent aria-expanded:bg-sidebar-accent",
                            editingSelection && "bg-sidebar-accent/65",
                        )}>
                        <ColorSwatch value={value} />
                    </PopoverTrigger>
                </TooltipTrigger>
                {!open && <TooltipContent side={side} sideOffset={8}>{label}</TooltipContent>}
            </Tooltip>
            <PopoverContent side={side} sideOffset={10} aria-label={label}
                className="max-h-[min(74dvh,32rem)] w-[min(17rem,calc(100vw_-_2rem))] overflow-y-auto">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <ColorSwatch value={value} />
                        <div>
                            <div className="font-medium">{label}</div>
                            <div className="text-xs text-muted-foreground">{scopeDescription}</div>
                            {value === null && <div className="text-xs text-muted-foreground">{t("board.colors.mixed")}</div>}
                        </div>
                    </div>
                    <Button type="button" size="icon-sm" variant="ghost" disabled={!currentHex} aria-pressed={favorite}
                        aria-label={t(favorite ? "board.colors.removeFavorite" : "board.colors.addFavorite")}
                        title={t(favorite ? "board.colors.removeFavorite" : "board.colors.addFavorite")} onClick={toggleFavorite}>
                        <Star aria-hidden className={cn("size-4", favorite && "fill-current text-amber-500")} />
                    </Button>
                </div>
                {children}

                <div role="group" aria-label={t("board.colors.palettes")} className="flex gap-1 rounded-lg bg-muted p-1">
                    {paletteKeys.map(key => (
                        <button key={key} type="button" aria-pressed={preferences.palette === key}
                            onClick={() => onPreferences(prev => ({ ...prev, palette: key }))}
                            className={cn("flex-1 rounded-md px-2 py-1 text-xs font-medium",
                                preferences.palette === key ? "bg-background text-primary shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                            {t(`board.colors.${key}`)}
                        </button>
                    ))}
                </div>
                {swatches(colorPalettes[preferences.palette], t(`board.colors.${preferences.palette}`))}

                {kind === "fill" && (
                    <button type="button" aria-pressed={value === "transparent"} onClick={() => applyColor("transparent")}
                        className="flex h-8 items-center gap-2 rounded-md px-1 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                        <ColorSwatch value="transparent" active={value === "transparent"} />
                        {t("board.colors.noFill")}
                    </button>
                )}

                {preferences.favorites.length > 0 && (
                    <div className="border-t border-border pt-2">
                        <p className="text-xs text-muted-foreground">{t("board.colors.favorites")}</p>
                        {swatches(preferences.favorites, t("board.colors.favorites"))}
                    </div>
                )}
                {preferences.recent.length > 0 && (
                    <div className="border-t border-border pt-2">
                        <p className="text-xs text-muted-foreground">{t("board.colors.recent")}</p>
                        {swatches(preferences.recent, t("board.colors.recent"))}
                    </div>
                )}

                <form className="space-y-1.5 border-t border-border pt-2" onSubmit={(event) => {
                    event.preventDefault()
                    applyHex()
                }}>
                    <label htmlFor={hexId} className="text-xs text-muted-foreground">{t("board.customColor")}</label>
                    <div className="flex items-center gap-1.5">
                        <input type="color" aria-label={t("board.colors.colorPicker")} value={parseHex(hex) ?? (currentHex || "#111827")}
                            onChange={event => {
                                setHex(event.target.value)
                                setInvalid(false)
                            }}
                            className="size-8 shrink-0 cursor-pointer rounded-md border border-border bg-background p-0.5" />
                        <Input id={hexId} value={hex} placeholder="#2563EB" spellCheck={false} aria-invalid={invalid}
                            aria-describedby={invalid ? `${hexId}-error` : undefined}
                            onChange={event => {
                                setHex(event.target.value)
                                setInvalid(false)
                            }}
                            className="h-8 min-w-0 flex-1 font-mono text-xs uppercase" />
                        <Button type="submit" size="sm">{t("board.colors.apply")}</Button>
                    </div>
                    {invalid && <p id={`${hexId}-error`} role="alert" className="text-xs text-destructive">{t("board.colors.invalidHex")}</p>}
                </form>
            </PopoverContent>
        </Popover>
    )
}

function ColorSwatch({ value, active = false, className }: { value: string | null; active?: boolean; className?: string }) {
    const transparent = value === "transparent"
    return (
        <span aria-hidden className={cn(
            "block size-5 shrink-0 rounded-md border border-foreground/20",
            active && "ring-2 ring-primary ring-offset-1 ring-offset-background",
            className,
        )}
        style={{
            backgroundColor: value === null || transparent ? "var(--background)" : value,
            backgroundImage: transparent
                ? "linear-gradient(135deg, transparent 46%, #ef4444 47% 53%, transparent 54%)"
                : value === null
                    ? "repeating-linear-gradient(135deg, transparent 0 3px, var(--muted-foreground) 3px 4px)"
                    : undefined,
        }} />
    )
}
