import { useRef } from "react"
import { useTranslation } from "react-i18next"
import { GripVertical, Plus, X } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { cn } from "@/shared/lib/utils"
import { ReorderHandle } from "./ReorderHandle"
import { moveEntry } from "@/entities/practice/questions"
import type { Kind } from "@/entities/practice/api"

export function AnswerFields({
    kind,
    options,
    correct,
    setOptions,
    setCorrect,
}: {
    kind: Kind
    options: string[]
    correct: number[]
    setOptions: (v: string[]) => void
    setCorrect: (v: number[]) => void
}) {
    const { t } = useTranslation()
    const inputs = useRef<HTMLDivElement>(null)
    function nextOption(index: number) {
        if (index === options.length) setOptions([...options, ""])
        requestAnimationFrame(() =>
            inputs.current?.querySelectorAll<HTMLInputElement>("input[data-option]")[index]?.focus(),
        )
    }
    const order = kind === "ORDERING"
    return (
        <div ref={inputs} className="space-y-2">
            <p className="text-[13px] text-muted-foreground">
                {t(
                    order
                        ? "practice.orderHint"
                        : kind === "SELECT_ONE"
                          ? "practice.oneHint"
                          : "practice.correctHint",
                )}
            </p>
            {options.map((opt, i) => (
                <div key={i} data-reorder-row={order ? "" : undefined} className="relative">
                    <Input
                        required
                        pattern=".*\S.*"
                        data-option=""
                        name={"option-" + i}
                        aria-label={t("practice.option") + " " + (i + 1)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                                e.preventDefault()
                                if (opt.trim()) nextOption(i + 1)
                            }
                        }}
                        value={opt}
                        placeholder={t("practice.option") + " " + (i + 1)}
                        className={cn(
                            "px-10",
                            order && "pl-14",
                            !order && correct.includes(i) && "border-primary/40 bg-accent/50",
                        )}
                        onChange={(e) => setOptions(options.map((v, j) => (j === i ? e.target.value : v)))}
                    />
                    {order ? (
                        <ReorderHandle
                            index={i}
                            total={options.length}
                            label={t("practice.dragEntry", { number: i + 1 })}
                            hint={t("practice.dragEntryHint")}
                            onMove={(to) => setOptions(moveEntry(options, i, to))}
                            className="num absolute left-1 top-1/2 flex h-8 w-11 -translate-y-1/2 items-center justify-center gap-1 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground data-dragging:bg-accent data-dragging:text-accent-foreground data-dragging:ring-2 data-dragging:ring-primary/60"
                        >
                            <GripVertical className="size-4 shrink-0" />
                            {i + 1}.
                        </ReorderHandle>
                    ) : (
                        <input
                            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 cursor-pointer accent-primary"
                            type={kind === "SELECT_ONE" ? "radio" : "checkbox"}
                            name="correct"
                            checked={correct.includes(i)}
                            aria-label={t("practice.correct") + " " + (i + 1)}
                            onChange={(e) =>
                                setCorrect(
                                    kind === "SELECT_ONE"
                                        ? [i]
                                        : e.target.checked
                                          ? [...correct, i]
                                          : correct.filter((c) => c !== i),
                                )
                            }
                        />
                    )}
                    {options.length > 2 && (
                        <Button
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={t("practice.delete") + " " + (i + 1)}
                            onClick={() => {
                                setOptions(options.filter((_, n) => n !== i))
                                setCorrect(correct.filter((n) => n !== i).map((n) => (n > i ? n - 1 : n)))
                            }}
                        >
                            <X />
                        </Button>
                    )}
                </div>
            ))}
            <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-accent-foreground"
                onClick={() => nextOption(options.length)}
            >
                <Plus />
                {t(order ? "practice.addEntry" : "practice.addOption")}
            </Button>
        </div>
    )
}

export function MatchFields({ pairs, update }: { pairs: string[][]; update: (pairs: string[][]) => void }) {
    const { t } = useTranslation()
    return (
        <div className="space-y-2">
            <p className="text-[13px] text-muted-foreground">{t("practice.matchHelp")}</p>
            {pairs.map((row, i) => (
                <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                    {row.map((v, j) => (
                        <Input
                            key={j}
                            required
                            pattern=".*\S.*"
                            aria-label={t(j ? "practice.right" : "practice.left") + " " + (i + 1)}
                            placeholder={t(j ? "practice.right" : "practice.left") + " " + (i + 1)}
                            value={v}
                            onChange={(e) =>
                                update(
                                    pairs.map((r, n) =>
                                        i === n ? r.map((x, k) => (k === j ? e.target.value : x)) : r,
                                    ),
                                )
                            }
                        />
                    ))}
                    <Button
                        type="button"
                        disabled={pairs.length <= 1}
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("practice.delete") + " " + (i + 1)}
                        onClick={() => update(pairs.filter((_, n) => n !== i))}
                    >
                        <X />
                    </Button>
                </div>
            ))}
            <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-accent-foreground"
                onClick={() => update([...pairs, ["", ""]])}
            >
                <Plus />
                {t("practice.addPair")}
            </Button>
        </div>
    )
}
