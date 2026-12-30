import type { Draft, Item, Kind } from "./api"

export const marker = "___"
export const isGap = (kind: Kind) => kind === "FILL_GAPS_SELECT" || kind === "FILL_GAPS_INPUT"

export function moveEntry<T>(entries: T[], from: number, to: number) {
    const next = [...entries]
    const [entry] = next.splice(from, 1)
    next.splice(to, 0, entry)
    return next
}

export function readPairs(content: Record<string, unknown>) {
    return Array.isArray(content.pairs)
        ? content.pairs.map((row) =>
              Array.isArray(row) ? [String(row[0] ?? ""), String(row[1] ?? "")] : ["", ""],
          )
        : []
}

// The first entry is the key. Older tasks stored all distractors in one comma-separated field.
export function readGaps(content: Record<string, unknown>) {
    const pairs = readPairs(content)
    const extras = content.gapAlternatives
    return String(content.text ?? "")
        .split(marker)
        .slice(1)
        .map((_, i) => {
            const [answer, other] = pairs[i] ?? ["", ""]
            const alternatives: string[] =
                Array.isArray(extras) && Array.isArray(extras[i])
                    ? extras[i].map(String)
                    : other.split(",").map((s) => s.trim())
            return [answer, ...(alternatives.length ? alternatives : [""])]
        })
}

export function gapContent(gaps: string[][], select: boolean) {
    const rows = gaps.map((row) => row.map((word) => word.trim()))
    return {
        pairs: rows.map(([answer, ...rest]) => [answer, select ? rest.join(", ") : ""]),
        // Keep individual choices lossless, including punctuation in phrases.
        gapAlternatives: select ? rows.map((row) => row.slice(1)) : undefined,
    }
}

// Reuse the answers on both sides of the edit, including when a gap is inserted before another.
export function editGaps(before: string, after: string, gaps: string[][], caret: number) {
    let start = 0
    while (start < caret && start < before.length && before[start] === after[start]) start++
    let end = 0
    while (
        end < after.length - caret &&
        end < before.length - start &&
        before[before.length - 1 - end] === after[after.length - 1 - end]
    )
        end++
    const count = (s: string) => s.split(marker).length - 1
    const left = count(after.slice(0, start))
    const right = count(after.slice(after.length - end))
    const inserted = count(after) - left - right
    return [
        ...gaps.slice(0, left),
        ...Array.from({ length: inserted }, () => ["", ""]),
        ...gaps.slice(gaps.length - right),
    ]
}

export function hasAnswer(draft?: Draft) {
    if (!draft) return false
    const a = draft.answer
    return Boolean(
        a.gaps?.some((v) => v.trim()) ||
        a.pairs?.some((pair) => pair[1]) ||
        a.selected?.length ||
        a.labels?.length ||
        a.order?.length ||
        String(a.value ?? "").trim() ||
        draft.media_object_ids.length,
    )
}

export function complete(item: Item, draft?: Draft) {
    if (!draft) return false
    const a = draft.answer
    if (a.gaps) return a.gaps.length > 0 && a.gaps.every((v) => v.trim())
    if (a.pairs) return a.pairs.length > 0 && a.pairs.every((row) => row[1])
    if (item.type === "NUMBER_INPUT")
        return !!String(a.value ?? "").trim() && Number.isFinite(Number(String(a.value).replace(",", ".")))
    return hasAnswer(draft)
}

export function focusQuestion(id: number) {
    const el = document.getElementById("task-" + id)
    el?.scrollIntoView({ block: "start", behavior: "instant" })
    el?.focus({ preventScroll: true })
}
