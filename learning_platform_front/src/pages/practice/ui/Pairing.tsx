import { useState } from "react"
import { useTranslation } from "react-i18next"
import type { Answer } from "@/entities/practice/api"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { MathText } from "./Formula"

// The API sends a sorted right column. Keep one permutation for this attempt on any device.
function shuffled(words: string[], seed: number) {
    const values = [...words]
    for (let i = values.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        const j = Math.floor((seed / 4294967296) * (i + 1))
        const v = values[j]
        values[j] = values[i]
        values[i] = v
    }
    if (values.length > 1 && values.every((v, i) => v === words[i])) values.push(values.shift()!)
    return values
}

export function Pairing({
    pairs,
    words,
    seed,
    answer,
    onAnswer,
    preview,
    readOnly,
}: {
    pairs: string[][]
    words: string[]
    seed: number
    answer?: Answer
    onAnswer?: (answer: Answer) => void
    preview: boolean
    readOnly: boolean
}) {
    const { t } = useTranslation()
    const [trial, setTrial] = useState<string[]>([])
    const choices = shuffled(words, seed)
    const selected = pairs.map((_, i) =>
        onAnswer || readOnly ? (answer?.pairs?.[i]?.[1] ?? "") : (trial[i] ?? ""),
    )
    const occupied = (v: string) =>
        v !== "" && selected.filter((s) => s === v).length >= words.filter((s) => s === v).length
    function pick(i: number, value: string) {
        const next = [...selected]
        if (occupied(value)) next[next.indexOf(value)] = ""
        next[i] = value
        if (onAnswer) onAnswer({ pairs: pairs.map(([word], j) => [word, next[j]]) })
        else setTrial(next)
    }
    return (
        <div className="space-y-2">
            {preview && (
                <p className="text-xs text-muted-foreground" aria-live="polite">
                    {t("exercise.pairsLeft", { n: selected.filter((s) => !s).length })}
                </p>
            )}
            {pairs.map(([left, right], i) => (
                <div key={i} className="grid grid-cols-2 items-stretch gap-2">
                    <div className="flex items-center rounded-lg bg-muted px-3 py-2">
                        <MathText text={left || t("practice.left") + " " + (i + 1)} />
                    </div>
                    {preview ? (
                        <NativeSelect
                            aria-label={t("practice.right") + " " + (i + 1)}
                            value={selected[i]}
                            onChange={(e) => pick(i, e.target.value)}
                        >
                            <option value="">{t("practice.choose")}</option>
                            {choices.map((v, n) => (
                                <option key={n} value={v}>
                                    {v}
                                    {selected[i] !== v && occupied(v)
                                        ? " · " + t("exercise.occupied", { n: selected.indexOf(v) + 1 })
                                        : ""}
                                </option>
                            ))}
                        </NativeSelect>
                    ) : (
                        <div className="flex items-center rounded-lg bg-accent px-3 py-2 text-accent-foreground">
                            <MathText text={readOnly ? selected[i] || "…" : right} />
                        </div>
                    )}
                </div>
            ))}
        </div>
    )
}
