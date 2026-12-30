import { Fragment, useState } from "react"
import { useTranslation } from "react-i18next"
import { ArrowDown, ArrowUp, Check, ChevronDown, Circle, GripVertical, Mic, Square } from "lucide-react"
import type { Answer, Kind } from "@/entities/practice/api"
import { ReorderHandle } from "./ReorderHandle"
import { isGap, marker, moveEntry, readGaps, readPairs } from "@/entities/practice/questions"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Textarea } from "@/shared/ui/Textarea"

type Props = {
    className?: string
    kind: Kind
    content: Record<string, unknown>
    preview?: boolean
    readOnly?: boolean
    answer?: Answer
    onAnswer?: (answer: Answer) => void
    activeGap?: number
    onGapFocus?: (i: number) => void
}

function GapText({ kind, content, preview, readOnly, activeGap, onGapFocus, answer, onAnswer }: Props) {
    const { t } = useTranslation()
    const gaps = readGaps(content)
    function setGap(index: number, value: string) {
        onAnswer?.({ gaps: gaps.map((_, i) => (i === index ? value : (answer?.gaps?.[i] ?? ""))) })
    }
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
                    const row = Array.isArray(content.gapOptions)
                        ? (content.gapOptions[i] as string[])
                        : gaps[i]
                    const number = t("practice.gap") + " " + (i + 1)
                    const options = row?.filter((v) => v.trim()).sort((a, b) => a.localeCompare(b))
                    return (
                        <Fragment key={i}>
                            {part}
                            {row &&
                                (!preview ? (
                                    <span className="mx-1 inline-block max-w-[calc(100%-0.5rem)] rounded-lg bg-accent px-2.5 py-1 align-middle text-sm font-medium text-accent-foreground">
                                        {readOnly ? answer?.gaps?.[i] || "___" : row[0] || number}
                                    </span>
                                ) : kind === "FILL_GAPS_SELECT" ? (
                                    <span className="relative mx-1 inline-grid max-w-[calc(100%-0.5rem)] align-middle text-sm leading-5">
                                        <select
                                            aria-label={number}
                                            onFocus={() => onGapFocus?.(i)}
                                            key={JSON.stringify(options)}
                                            {...(onAnswer
                                                ? {
                                                      value: answer?.gaps?.[i] ?? "",
                                                      onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                                                          setGap(i, e.target.value),
                                                  }
                                                : { defaultValue: "" })}
                                            className={cn(
                                                "h-9 max-w-full min-w-0 cursor-pointer appearance-none truncate rounded-lg border border-primary/40 bg-card pl-2.5 pr-8 font-medium text-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                                                activeGap === i && "border-primary bg-accent",
                                            )}
                                        >
                                            <option value="" disabled={!onAnswer}>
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
                                        {...(onAnswer && {
                                            value: answer?.gaps?.[i] ?? "",
                                            onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                                                setGap(i, e.target.value),
                                        })}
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

function Order({
    options,
    preview,
    answer,
    onAnswer,
}: { options: string[] } & Pick<Props, "preview" | "answer" | "onAnswer">) {
    const { t } = useTranslation()
    const [trial, setTrial] = useState(() => options.map((_, i) => i).reverse())
    const order = onAnswer ? (answer?.order ?? options) : preview ? trial.map((i) => options[i]) : options
    function move(from: number, to: number) {
        if (onAnswer) onAnswer({ order: moveEntry(order, from, to) })
        else setTrial(moveEntry(trial, from, to))
    }
    return (
        <ol className="space-y-2">
            {order.map((value, i) => (
                <li
                    data-reorder-row
                    className={cn(
                        "flex items-center rounded-lg border",
                        preview ? "gap-1 pr-1.5" : "gap-3 px-3 py-2",
                    )}
                    key={i}
                >
                    {preview ? (
                        <ReorderHandle
                            index={i}
                            total={order.length}
                            label={t("practice.dragEntry", { number: i + 1 }) + " · " + value}
                            hint={t("practice.dragEntryHint")}
                            onMove={(to) => move(i, to)}
                            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 self-stretch rounded-lg px-2 py-2 text-left hover:bg-accent/60"
                        >
                            <GripVertical className="size-4 shrink-0 opacity-60" />
                            <span className="num opacity-75">{i + 1}.</span>
                            <span className="min-w-0 flex-1">{value}</span>
                        </ReorderHandle>
                    ) : (
                        <>
                            <span className="num text-sm text-muted-foreground">{i + 1}.</span>
                            <span className="min-w-0 flex-1">{value}</span>
                        </>
                    )}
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
                                        onClick={() => move(i, i + step)}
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

export function QuestionView({
    className,
    kind,
    content,
    preview = false,
    readOnly = false,
    activeGap,
    onGapFocus,
    answer,
    onAnswer,
}: Props) {
    const { t } = useTranslation()
    const [trial, setTrial] = useState<number[]>([])
    const selected = onAnswer ? (answer?.selected ?? []) : trial
    const text = String(content.text ?? "")
    const options = Array.isArray(content.options) ? content.options.map(String) : []
    const correct = Array.isArray(content.correct) ? content.correct : []
    const pairs = Array.isArray(content.left) ? content.left.map((x) => [String(x), ""]) : readPairs(content)
    const translations = Array.isArray(content.right)
        ? content.right.map(String)
        : pairs
              .map((row) => row[1])
              .filter(Boolean)
              .sort()
    function setSelected(indices: number[]) {
        if (!onAnswer) setTrial(indices)
        else if (kind === "RATING") onAnswer({ value: indices[0] })
        else onAnswer({ selected: indices, labels: indices.map((i) => options[i]) })
    }
    const single = kind === "SELECT_ONE"
    const Mark = single ? Circle : Square
    return (
        <div className={cn("min-w-0 space-y-3 text-sm [overflow-wrap:anywhere]", className)}>
            {!text.trim() ? (
                <p className="text-muted-foreground">{t("practice.emptyPreview")}</p>
            ) : isGap(kind) ? (
                <GapText
                    answer={answer}
                    onAnswer={onAnswer}
                    activeGap={activeGap}
                    onGapFocus={onGapFocus}
                    kind={kind}
                    preview={preview}
                    readOnly={readOnly}
                    content={content}
                />
            ) : (
                <p className="max-w-[72ch] whitespace-pre-wrap text-[15px] leading-6">{text}</p>
            )}
            {(single || kind === "SELECT_MANY") && (
                <ul className={cn("grid auto-rows-fr gap-2", !preview && !readOnly && "sm:grid-cols-2")}>
                    {options.map((value, i) => {
                        const checked = readOnly
                            ? (answer?.selected?.includes(i) ?? answer?.labels?.includes(value))
                            : (preview ? selected : correct).includes(i)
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
                                        checked
                                            ? "border-primary/40 bg-accent text-accent-foreground"
                                            : "bg-card",
                                        preview &&
                                            "cursor-pointer hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring",
                                    )}
                                >
                                    {checked && readOnly && (
                                        <span className="sr-only">{t("attempt.chosen")} </span>
                                    )}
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
            {kind === "ORDERING" && (
                <Order
                    key={options.length}
                    options={readOnly ? (answer?.order ?? options) : options}
                    preview={preview}
                    answer={answer}
                    onAnswer={onAnswer}
                />
            )}
            {kind === "ORDERING" && onAnswer && !answer?.order && (
                <Button variant="outline" size="sm" onClick={() => onAnswer({ order: options })}>
                    <Check />
                    {t("attempt.keepOrder")}
                </Button>
            )}
            {kind === "MATCHING" && (
                <div className="space-y-2">
                    {pairs.map(([left, right], i) => (
                        <div key={i} className="grid grid-cols-2 items-stretch gap-2">
                            <div className="flex items-center rounded-lg bg-muted px-3 py-2">
                                {left || t("practice.left") + " " + (i + 1)}
                            </div>
                            {preview ? (
                                <NativeSelect
                                    aria-label={t("practice.right") + " " + (i + 1)}
                                    {...(onAnswer
                                        ? {
                                              value: answer?.pairs?.[i]?.[1] ?? "",
                                              onChange: (e: React.ChangeEvent<HTMLSelectElement>) =>
                                                  onAnswer({
                                                      pairs: pairs.map(([word], index) => [
                                                          word,
                                                          index === i
                                                              ? e.target.value
                                                              : (answer?.pairs?.[index]?.[1] ?? ""),
                                                      ]),
                                                  }),
                                          }
                                        : { defaultValue: "" })}
                                >
                                    <option disabled={!onAnswer} value="">
                                        {t("practice.choose")}
                                    </option>
                                    {translations.map((v, n) => (
                                        <option key={n}>{v}</option>
                                    ))}
                                </NativeSelect>
                            ) : (
                                <div className="flex items-center rounded-lg bg-accent px-3 py-2 text-accent-foreground">
                                    {readOnly ? answer?.pairs?.[i]?.[1] || "…" : right}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
            {readOnly &&
                (kind === "TEXT_INPUT" || kind === "NUMBER_INPUT" || kind === "OPEN_ANSWER") &&
                String(answer?.value ?? "").trim() && (
                    <div className="whitespace-pre-wrap rounded-lg border border-primary/30 bg-accent px-3 py-2.5 text-accent-foreground">
                        {String(answer?.value)}
                    </div>
                )}
            {!readOnly &&
                (kind === "TEXT_INPUT" || kind === "NUMBER_INPUT") &&
                (preview ? (
                    <Input
                        aria-label={t("practice." + kind)}
                        autoComplete="off"
                        placeholder={t("practice.enter")}
                        inputMode={kind === "NUMBER_INPUT" ? "decimal" : undefined}
                        type={kind === "NUMBER_INPUT" && !onAnswer ? "number" : "text"}
                        {...(onAnswer && {
                            value: String(answer?.value ?? ""),
                            onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                                onAnswer({ value: e.target.value }),
                        })}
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
                <Textarea
                    aria-label={t("practice." + kind)}
                    placeholder={t("practice.enter")}
                    rows={4}
                    {...(onAnswer && {
                        value: String(answer?.value ?? ""),
                        onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
                            onAnswer({ value: e.target.value }),
                    })}
                />
            )}
            {preview && !onAnswer && kind === "AUDIO_ANSWER" && (
                <p className="flex items-center gap-3 rounded-lg border border-dashed bg-surface-2 p-4 text-muted-foreground">
                    <Mic className="size-5 shrink-0" />
                    {t("practice.audioPreview")}
                </p>
            )}
            {readOnly && kind === "RATING" && (
                <div className="grid max-w-xs grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <span
                            key={n}
                            className={cn(
                                "grid h-9 place-items-center rounded-lg border font-medium",
                                answer?.value === n && "border-primary bg-primary text-primary-foreground",
                            )}
                        >
                            {answer?.value === n && <span className="sr-only">{t("attempt.chosen")} </span>}
                            {n}
                        </span>
                    ))}
                </div>
            )}
            {preview && kind === "RATING" && (
                <div className="grid max-w-xs grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                        <Button
                            type="button"
                            size="icon"
                            key={n}
                            aria-pressed={onAnswer ? answer?.value === n : selected.includes(n)}
                            className="w-full"
                            variant={
                                (onAnswer ? answer?.value === n : selected.includes(n))
                                    ? "default"
                                    : "outline"
                            }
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
