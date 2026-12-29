import { Fragment, useState } from "react"
import { useTranslation } from "react-i18next"
import { ArrowDown, ArrowUp, Check, ChevronDown, Circle, Mic, Square } from "lucide-react"
import type { Kind } from "@/entities/practice/api"
import { isGap, marker, readGaps, readPairs } from "@/entities/practice/questions"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Textarea } from "@/shared/ui/Textarea"

type Props = {
    kind: Kind
    content: Record<string, unknown>
    preview?: boolean
    activeGap?: number
    onGapFocus?: (i: number) => void
}

function GapText({ kind, content, preview, activeGap, onGapFocus }: Props) {
    const { t } = useTranslation()
    const gaps = readGaps(content)
    return (
        <div
            className={cn(
                "whitespace-pre-wrap text-[15px] [overflow-wrap:anywhere]",
                preview ? "leading-[2.9]" : "leading-9",
            )}
        >
            {String(content.text)
                .split(marker)
                .map((part, i) => {
                    const row = gaps[i]
                    const number = t("practice.gap") + " " + (i + 1)
                    const options = row?.filter((v) => v.trim()).sort((a, b) => a.localeCompare(b))
                    return (
                        <Fragment key={i}>
                            {part}
                            {row &&
                                (!preview ? (
                                    <span className="mx-1 inline-block max-w-[calc(100%-0.5rem)] rounded-lg bg-accent px-2.5 py-1 align-middle text-sm font-medium text-accent-foreground">
                                        {row[0] || number}
                                    </span>
                                ) : kind === "FILL_GAPS_SELECT" ? (
                                    <span className="relative mx-1 inline-grid max-w-[calc(100%-0.5rem)] align-middle text-sm leading-5">
                                        <select
                                            aria-label={number}
                                            onFocus={() => onGapFocus?.(i)}
                                            key={JSON.stringify(options)}
                                            defaultValue=""
                                            className={cn(
                                                "h-9 max-w-full min-w-0 cursor-pointer appearance-none truncate rounded-lg border border-primary/40 bg-card pl-2.5 pr-8 font-medium text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                                                activeGap === i && "border-primary bg-accent",
                                            )}
                                        >
                                            <option value="" disabled>
                                                {t("practice.choose")}
                                            </option>
                                            {options.map((word, j) => (
                                                <option key={j} value={word}>
                                                    {word}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-accent-foreground" />
                                    </span>
                                ) : (
                                    <Input
                                        aria-label={number}
                                        onFocus={() => onGapFocus?.(i)}
                                        placeholder={number}
                                        className={cn(
                                            "mx-1 inline-block h-9 w-32 max-w-[calc(100%-0.5rem)] align-middle",
                                            activeGap === i && "border-primary bg-accent",
                                        )}
                                    />
                                ))}
                        </Fragment>
                    )
                })}
        </div>
    )
}

function Order({ options, preview }: { options: string[]; preview?: boolean }) {
    const { t } = useTranslation()
    const [order, setOrder] = useState(() => options.map((_, i) => i).reverse())
    return (
        <ol className="space-y-2">
            {(preview ? order.map((i) => options[i]) : options).map((value, i) => (
                <li className="flex items-center gap-3 rounded-lg border px-3 py-2" key={i}>
                    <span className="num text-sm text-muted-foreground">{i + 1}.</span>
                    <span className="min-w-0 flex-1">{value}</span>
                    {preview && (
                        <span className="flex">
                            {([-1, 1] as const).map((step) => {
                                const Icon = step === 1 ? ArrowDown : ArrowUp
                                return (
                                    <Button
                                        key={step}
                                        size="icon-xs"
                                        type="button"
                                        variant="ghost"
                                        aria-label={t(step === 1 ? "practice.down" : "practice.up")}
                                        disabled={order[i + step] === undefined}
                                        onClick={() => {
                                            const next = [...order]
                                            next[i] = order[i + step]
                                            next[i + step] = order[i]
                                            setOrder(next)
                                        }}
                                    >
                                        <Icon />
                                    </Button>
                                )
                            })}
                        </span>
                    )}
                </li>
            ))}
        </ol>
    )
}

export function QuestionView({ kind, content, preview = false, activeGap, onGapFocus }: Props) {
    const { t } = useTranslation()
    const [selected, setSelected] = useState<number[]>([])
    const text = String(content.text ?? "")
    const options = Array.isArray(content.options) ? content.options.map(String) : []
    const correct = Array.isArray(content.correct) ? content.correct : []
    const pairs = readPairs(content)
    const single = kind === "SELECT_ONE"
    const Mark = single ? Circle : Square
    return (
        <div className="min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]">
            {!text.trim() ? (
                <p className="text-muted-foreground">{t("practice.emptyPreview")}</p>
            ) : isGap(kind) ? (
                <GapText
                    activeGap={activeGap}
                    onGapFocus={onGapFocus}
                    kind={kind}
                    preview={preview}
                    content={content}
                />
            ) : (
                <p className="max-w-[72ch] whitespace-pre-wrap text-[15px] leading-6">{text}</p>
            )}
            {(single || kind === "SELECT_MANY") && (
                <ul className={cn("grid auto-rows-fr gap-2", !preview && "sm:grid-cols-2")}>
                    {options.map((value, i) => {
                        const checked = (preview ? selected : correct).includes(i)
                        const Tag = preview ? "button" : "div"
                        return (
                            <li key={i}>
                                <Tag
                                    {...(preview
                                        ? {
                                              type: "button" as const,
                                              "aria-pressed": checked,
                                              onClick: () =>
                                                  setSelected(
                                                      single
                                                          ? [i]
                                                          : checked
                                                            ? selected.filter((j) => j !== i)
                                                            : [...selected, i],
                                                  ),
                                          }
                                        : {})}
                                    className={cn(
                                        "flex h-full min-h-10 w-full items-center gap-2.5 rounded-[10px] border px-3 py-2 text-left",
                                        checked ? "border-primary/40 bg-accent text-accent-foreground" : "bg-card",
                                        preview &&
                                            "cursor-pointer hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring",
                                    )}
                                >
                                    {checked ? (
                                        <span
                                            className={cn(
                                                "grid size-4 shrink-0 place-items-center bg-primary text-primary-foreground",
                                                single ? "rounded-full" : "rounded",
                                            )}
                                        >
                                            <Check className="size-3" strokeWidth={3} />
                                        </span>
                                    ) : (
                                        <Mark className="size-4 shrink-0 text-muted-foreground" />
                                    )}
                                    {value || (
                                        <span className="text-muted-foreground">
                                            {t("practice.option")} {i + 1}
                                        </span>
                                    )}
                                </Tag>
                            </li>
                        )
                    })}
                </ul>
            )}
            {kind === "ORDERING" && <Order key={options.length} options={options} preview={preview} />}
            {kind === "MATCHING" && (
                <div className="space-y-2">
                    {pairs.map(([left, right], i) => (
                        <div key={i} className="grid grid-cols-2 items-stretch gap-2">
                            <div className="flex items-center rounded-lg bg-muted px-3 py-2">
                                {left || t("practice.left") + " " + (i + 1)}
                            </div>
                            {preview ? (
                                <NativeSelect aria-label={t("practice.right") + " " + (i + 1)} defaultValue="">
                                    <option disabled value="">
                                        {t("practice.choose")}
                                    </option>
                                    {pairs
                                        .map((row) => row[1])
                                        .filter(Boolean)
                                        .sort()
                                        .map((v, n) => (
                                            <option key={n}>{v}</option>
                                        ))}
                                </NativeSelect>
                            ) : (
                                <div className="flex items-center rounded-lg bg-accent px-3 py-2 text-accent-foreground">
                                    {right}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
            {(kind === "TEXT_INPUT" || kind === "NUMBER_INPUT") &&
                (preview ? (
                    <Input
                        aria-label={t("practice." + kind)}
                        autoComplete="off"
                        placeholder={t("practice.enter")}
                        type={kind === "NUMBER_INPUT" ? "number" : "text"}
                    />
                ) : (
                    content.answer != null &&
                    content.answer !== "" && (
                        <p className="text-muted-foreground">
                            {t("practice.correct")} ·{" "}
                            <strong className="font-medium text-accent-foreground">
                                {String(content.answer)}
                            </strong>
                        </p>
                    )
                ))}
            {preview && kind === "OPEN_ANSWER" && (
                <Textarea aria-label={t("practice." + kind)} placeholder={t("practice.enter")} rows={4} />
            )}
            {preview && kind === "AUDIO_ANSWER" && (
                <p className="flex items-center gap-3 rounded-lg border border-dashed bg-surface-2 p-4 text-muted-foreground">
                    <Mic className="size-5 shrink-0" />
                    {t("practice.audioPreview")}
                </p>
            )}
            {preview && kind === "RATING" && (
                <div className="grid max-w-xs grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <Button
                            type="button"
                            size="icon"
                            key={n}
                            aria-pressed={selected.includes(n)}
                            className="w-full"
                            variant={selected.includes(n) ? "default" : "outline"}
                            onClick={() => setSelected([n])}
                        >
                            {n}
                        </Button>
                    ))}
                </div>
            )}
        </div>
    )
}
