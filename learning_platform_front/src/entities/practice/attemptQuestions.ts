import { types, type Attempt, type Item, type Session } from "./api"

// Older gateways return just the attempt. Keep the last set of student-facing
// prompts in this tab only, without any answers, grading keys or scores.
const storageKey = "practice.latest-prompts"
type Snapshot = { key: string; items: Item[] }
let latest: Snapshot | undefined

function snapshotKey(userId: number, practiceId: number, attempt: Attempt) {
    return [userId, practiceId, attempt.id, attempt.started_at].join(":")
}

export function rememberQuestions(userId: number, { practice, attempt }: Session) {
    if (!practice.practice_items?.length) return
    const key = snapshotKey(userId, practice.id, attempt)
    const items = practice.practice_items.map(
        ({ id, type, content, grading_type, max_score, practice_item_medias }) => {
            const { text, options, left, right, gapOptions } = content
            return {
                id,
                type,
                grading_type,
                max_score,
                practice_item_medias: practice_item_medias?.map(({ media_object_id }) => ({
                    media_object_id,
                })),
                content: { text, options, left, right, gapOptions },
            }
        },
    )
    latest = { key, items }
    try {
        sessionStorage.setItem(storageKey, JSON.stringify(latest))
    } catch {
        // Keep the in-memory copy when storage is disabled.
    }
}

export function recentQuestions(userId: number, practiceId: number, attempt: Attempt) {
    const key = snapshotKey(userId, practiceId, attempt)
    if (latest?.key === key) return latest.items
    try {
        const saved: Snapshot | null = JSON.parse(sessionStorage.getItem(storageKey) ?? "null")
        if (
            saved?.key === key &&
            Array.isArray(saved.items) &&
            saved.items.every((item) => types.includes(item.type) && typeof item.content?.text === "string")
        )
            return saved.items
    } catch {
        // A missing snapshot must not hide answers returned by the server.
    }
    return null
}

export function orderQuestions(items: Item[] | null | undefined, attempt: Attempt) {
    if (!items?.length) return null
    const byId = new Map(items.map((item) => [item.id, item]))
    const order = attempt.questions_order?.length ? attempt.questions_order : items.map((item) => item.id)
    if (order.some((id) => !byId.has(id))) return null
    const included = new Set(order)
    if (attempt.answers?.some((entry) => !included.has(entry.practice_item_id))) return null
    return order.map((id) => byId.get(id)!)
}
