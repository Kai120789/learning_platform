import { useRef } from "react"
import { useTranslation } from "react-i18next"
import { Check, Plus, X, Undo2 } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { cn } from "@/shared/lib/utils"

export function GapFields({
    gaps,
    active,
    select,
    activate,
    update,
    remove,
}: {
    gaps: string[][]
    active: number
    select: boolean
    activate: (i: number) => void
    update: (row: string[]) => void
    remove: () => void
}) {
    const { t } = useTranslation()
    const inputs = useRef<HTMLDivElement>(null)
    const row = gaps[active]
    function focusNext(index: number) {
        if (index === row.length) update([...row, ""])
        requestAnimationFrame(() => inputs.current?.querySelectorAll("input")[index]?.focus())
    }
    if (!row) return null
    return (
        <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
                {gaps.map(([word], i) => (
                    <button
                        type="button"
                        key={i}
                        aria-pressed={i === active}
                        className={cn(
                            "flex h-8 max-w-40 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium",
                            i === active ? "border-primary/40 bg-accent text-accent-foreground" : "hover:bg-muted",
                        )}
                        onClick={() => activate(i)}
                    >
                        <span className="num">{i + 1}.</span>
                        <span className="truncate">{word || t("practice.gap")}</span>
                    </button>
                ))}
                <Button
                    aria-label={t("practice.undoBlank")}
                    title={t("practice.undoBlank")}
                    className="ml-auto text-muted-foreground max-sm:w-8 max-sm:px-0"
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={remove}
                >
                    <Undo2 />
                    <span className="max-sm:hidden">{t("practice.undoBlank")}</span>
                </Button>
            </div>
            <div ref={inputs} className="space-y-2" key={active}>
                {(select ? row : row.slice(0, 1)).map((word, i) => {
                    const label = i ? t("practice.alternative") + " " + i : t("practice.correct")
                    return (
                        <div key={i} className="relative">
                            {i === 0 ? (
                                <Check
                                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-accent-foreground"
                                    strokeWidth={2.5}
                                    aria-hidden
                                />
                            ) : (
                                <span className="num absolute left-3 top-1/2 w-4 -translate-y-1/2 text-center text-xs text-muted-foreground">
                                    {i}
                                </span>
                            )}
                            <Input
                                value={word}
                                onKeyDown={(e) => {
                                    if (select && e.key === "Enter" && !e.nativeEvent.isComposing) {
                                        e.preventDefault()
                                        if (word.trim()) focusNext(i + 1)
                                    }
                                }}
                                placeholder={label}
                                aria-label={label}
                                onChange={(e) => update(row.map((v, j) => (j === i ? e.target.value : v)))}
                                className={cn("pl-10", i === 0 ? "border-primary/40 bg-accent/50 pr-20" : "pr-10")}
                            />
                            {i === 0 ? (
                                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-accent-foreground">
                                    {word && t("practice.key")}
                                </span>
                            ) : (
                                row.length > 2 && (
                                    <Button
                                        variant="ghost"
                                        size="icon-xs"
                                        type="button"
                                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                                        aria-label={t("practice.delete") + " " + i}
                                        onClick={() => update(row.filter((_, j) => j !== i))}
                                    >
                                        <X />
                                    </Button>
                                )
                            )}
                        </div>
                    )
                })}
                {select && (
                    <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-accent-foreground"
                        onClick={() => focusNext(row.length)}
                    >
                        <Plus />
                        {t("practice.addOption")}
                    </Button>
                )}
            </div>
        </div>
    )
}
