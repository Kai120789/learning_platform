import { useCallback, useEffect, useRef, useState } from "react"
import { useBlocker } from "react-router-dom"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { practiceApi, type Attempt, type Item, type ReviewEntry } from "./api"

export type Mark = Omit<ReviewEntry, "score"> & { score: number | null }
type Draft = { comment: string; changes: Record<number, Mark> }
type State = "saved" | "saving" | "error"

function readDraft(key: string, data: Attempt): Draft {
    if (data.status === "SUBMITTED") {
        try {
            const json = sessionStorage.getItem(key)
            if (json) return JSON.parse(json)
        } catch {
            /* Session storage may be disabled. */
        }
    }
    return { comment: data.comment ?? "", changes: {} }
}

export function useReview(path: string, data: Attempt, items: Item[], reload: () => void) {
    const tutor = useAppSelector(getUserFullData)?.user.userID
    const key = ["practice.review", tutor, path, data.started_at].join(":")
    const submitted = data.status === "SUBMITTED"
    const [draft, setDraft] = useState(() => readDraft(key, data))
    const [marks, setMarks] = useState(() => {
        const result: Record<number, Mark> = {}
        for (const entry of data.answers ?? []) {
            const id = entry.practice_item_id
            result[id] = draft.changes[id] ?? {
                practice_item_id: id,
                score: entry.score,
                review_comment: entry.review_comment ?? "",
                media_reviews: [],
            }
        }
        return result
    })
    const [state, setState] = useState<State>("saved")
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const [localError, setLocalError] = useState(false)
    const current = useRef(draft)
    const sending = useRef<Promise<void> | null>(null)
    const timer = useRef<number | undefined>(undefined)
    const done = useRef(false)
    const required = items.filter(
        (item) => item.type !== "THEORY" && item.grading_type !== "NONE" && marks[item.id],
    )
    const missing = required.filter((item) => marks[item.id].score == null)
    const graded = new Set(required.map((item) => item.id))
    const pending = Object.values(draft.changes)
    const deferred = pending.filter((mark) => graded.has(mark.practice_item_id) && mark.score == null)
    const changed = pending.length > 0 || draft.comment !== (data.comment ?? "")

    const store = useCallback(
        (next: Draft) => {
            current.current = next
            setDraft(next)
            if (!submitted) return
            try {
                if (!next.comment && !Object.keys(next.changes).length) sessionStorage.removeItem(key)
                else sessionStorage.setItem(key, JSON.stringify(next))
                setLocalError(false)
            } catch {
                setLocalError(true)
            }
        },
        [key, submitted],
    )

    // A missing score would become zero in proto3. Keep ungraded notes in this tab.
    const ready = useCallback(
        (changes: Draft["changes"]) =>
            Object.values(changes)
                .filter(
                    (mark) =>
                        mark.score != null ||
                        items.some(
                            (item) => item.id === mark.practice_item_id && item.grading_type === "NONE",
                        ),
                )
                .map((mark) => ({ ...mark, score: mark.score ?? 0 })),
        [items],
    )

    const flush = useCallback(async () => {
        window.clearTimeout(timer.current)
        if (sending.current) return sending.current
        async function send() {
            while (true) {
                const snapshot = current.current.changes
                const batch = ready(snapshot)
                if (!batch.length) break
                setState("saving")
                await practiceApi.saveReview(path, batch)
                const changes = { ...current.current.changes }
                for (const { practice_item_id: id } of batch) {
                    if (changes[id] === snapshot[id]) delete changes[id]
                }
                store({ ...current.current, changes })
            }
            setState("saved")
        }
        sending.current = send()
            .catch((error) => {
                setState("error")
                throw error
            })
            .finally(() => {
                sending.current = null
            })
        return sending.current
    }, [path, ready, store])

    const save = useCallback(() => {
        void flush().catch(() => {})
    }, [flush])
    useEffect(() => {
        if (!submitted) return
        if (Object.keys(current.current.changes).length) save()
        window.addEventListener("online", save)
        return () => {
            window.clearTimeout(timer.current)
            window.removeEventListener("online", save)
        }
    }, [submitted, save])
    const unsafe = busy || (submitted ? (changed && localError) || state !== "saved" : changed)
    const blocker = useBlocker(() => !done.current && unsafe)
    useEffect(() => {
        if (!unsafe) return
        function warn(e: BeforeUnloadEvent) {
            if (!done.current) {
                e.preventDefault()
                e.returnValue = true
            }
        }
        window.addEventListener("beforeunload", warn)
        return () => window.removeEventListener("beforeunload", warn)
    }, [unsafe])

    function change(id: number, patch: Partial<Mark>, delay = false) {
        const mark = { ...marks[id], ...patch }
        setMarks((prev) => ({ ...prev, [id]: mark }))
        const changes = { ...current.current.changes, [id]: mark }
        if (
            graded.has(id) &&
            mark.score == null &&
            !mark.review_comment &&
            !mark.media_reviews.some((m) => m.annotations.objects.length)
        )
            delete changes[id]
        store({ ...current.current, changes })
        setFailed(false)
        if (!submitted) return
        if (!ready({ [id]: mark }).length) return
        setState("saving")
        window.clearTimeout(timer.current)
        if (delay) timer.current = window.setTimeout(save, 700)
        else save()
    }
    async function finish(action: "complete" | "return" | "update") {
        if (busy || deferred.length || (action === "complete" && missing.length)) return
        setBusy(true)
        setFailed(false)
        try {
            if (submitted) await flush()
            const { comment, changes } = current.current
            if (action === "return") await practiceApi.returnAttempt(path, comment)
            else if (action === "complete") await practiceApi.completeReview(path, comment)
            else await practiceApi.updateReview(path, ready(changes), comment)
            done.current = true
            try {
                sessionStorage.removeItem(key)
            } catch {
                /* storage disabled */
            }
            reload()
        } catch {
            setBusy(false)
            setFailed(true)
        }
    }
    return {
        marks,
        state,
        change,
        save,
        busy,
        failed,
        missing,
        required,
        changed,
        finish,
        deferred,
        localError,
        blocker,
        comment: draft.comment,
        setComment: (comment: string) => store({ ...current.current, comment }),
    }
}
