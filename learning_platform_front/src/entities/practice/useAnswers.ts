import { useCallback, useEffect, useRef, useState } from "react"
import { useBlocker } from "react-router-dom"
import { practiceApi, type Attempt, type Answer, type Draft, type Session } from "./api"

export function initialAnswers(attempt: Attempt) {
    const drafts: Record<number, Draft> = {}
    for (const entry of attempt.answers ?? []) {
        drafts[entry.practice_item_id] = {
            practice_item_id: entry.practice_item_id,
            answer: entry.answer ?? {},
            media_object_ids: entry.practice_attempt_answer_medias?.map((m) => m.media_object_id) ?? [],
        }
    }
    return drafts
}

type Outbox = { revision: number; entries: Draft[] }

function readPending(key: string, session: Session): Outbox {
    try {
        const saved = JSON.parse(sessionStorage.getItem(key) ?? "null")
        if (
            saved &&
            Number.isInteger(saved.revision) &&
            Array.isArray(saved.entries) &&
            saved.entries.every(
                (e: Draft) =>
                    e.answer &&
                    Array.isArray(e.media_object_ids) &&
                    session.practice.practice_items?.some((item) => item.id === e.practice_item_id),
            )
        )
            return saved
    } catch {
        /* Storage can be disabled. */
    }
    return { revision: session.attempt.revision, entries: [] }
}

export function useAnswers(session: Session, disabled: boolean, userId?: number) {
    const { practice, attempt } = session
    const key = [
        "practice.answers",
        userId ?? attempt.student_id,
        practice.id,
        attempt.id,
        attempt.started_at,
    ].join(":")
    const [outbox] = useState(() => readPending(key, session))
    const [conflict, setConflict] = useState(
        outbox.entries.length > 0 && outbox.revision !== attempt.revision,
    )
    const [answers, setAnswers] = useState(() => {
        const merged = initialAnswers(attempt)
        for (const entry of outbox.entries) merged[entry.practice_item_id] = entry
        return merged
    })
    const current = useRef(answers)
    const pending = useRef(new Map(outbox.entries.map((entry) => [entry.practice_item_id, entry])))
    const revision = useRef(attempt.revision)
    const inflight = useRef<Promise<number> | null>(null)
    const [state, setState] = useState<"saved" | "saving" | "error">(
        outbox.entries.length ? "saving" : "saved",
    )
    const [savedAt, setSavedAt] = useState<Date>()
    const [uploads, setUploads] = useState(0)

    const [storageFailed, setStorageFailed] = useState(false)
    const persist = useCallback(() => {
        try {
            if (!pending.current.size) sessionStorage.removeItem(key)
            else
                sessionStorage.setItem(
                    key,
                    JSON.stringify({ revision: revision.current, entries: [...pending.current.values()] }),
                )
            setStorageFailed(false)
        } catch {
            setStorageFailed(true)
        }
    }, [key])
    // Only one request may spend the current revision. Edits made while it runs stay in the next batch.
    const flush = useCallback(() => {
        if (inflight.current) return inflight.current
        if (!pending.current.size) return Promise.resolve(revision.current)
        setState("saving")
        async function send() {
            while (pending.current.size) {
                const batch = [...pending.current.values()]
                const next = await practiceApi.saveAnswers(practice.id, attempt.id, revision.current, batch)
                if (next !== revision.current + 1) throw new Error("Unexpected practice revision")
                revision.current = next
                for (const draft of batch) {
                    if (pending.current.get(draft.practice_item_id) === draft)
                        pending.current.delete(draft.practice_item_id)
                }
                persist()
            }
            setSavedAt(new Date())
            setState("saved")
            return revision.current
        }
        inflight.current = send()
            .catch((error) => {
                setState("error")
                throw error
            })
            .finally(() => {
                inflight.current = null
            })
        return inflight.current
    }, [practice.id, attempt.id, persist])

    const save = useCallback(() => {
        if (conflict || disabled) return
        void flush().catch(() => {})
    }, [flush, conflict, disabled])
    useEffect(() => {
        if (outbox.entries.length) save()
    }, [save, outbox])
    function resolve(local: boolean) {
        if (!local) {
            pending.current.clear()
            current.current = initialAnswers(attempt)
            setAnswers(current.current)
            setState("saved")
        }
        persist()
        setConflict(false)
    }

    function update(id: number, patch: Answer, media?: string[]) {
        const previous = current.current[id]
        const draft: Draft = {
            practice_item_id: id,
            answer: { ...previous?.answer, ...patch },
            media_object_ids: media ?? previous?.media_object_ids ?? [],
        }
        current.current = { ...current.current, [id]: draft }
        pending.current.set(id, draft)
        persist()
        setAnswers(current.current)
        save()
    }
    function attach(id: number, ids: string[], names: string[]) {
        if (practice.practice_items?.some((item) => item.id === id && item.type === "AUDIO_ANSWER")) {
            update(id, { filenames: names }, ids)
            return
        }
        const draft = current.current[id]
        update(id, { filenames: [...(draft?.answer.filenames ?? []), ...names] }, [
            ...(draft?.media_object_ids ?? []),
            ...ids,
        ])
    }
    function remove(id: number, index: number) {
        const draft = current.current[id]
        update(
            id,
            { filenames: draft.answer.filenames?.filter((_, i) => i !== index) },
            draft.media_object_ids.filter((_, i) => i !== index),
        )
    }
    const dirty = !disabled && (state !== "saved" || uploads > 0)
    // React may still be rendering the previous save state when submit succeeds.
    const blocker = useBlocker(() => !disabled && (pending.current.size > 0 || uploads > 0))
    useEffect(() => {
        if (!dirty) return
        function beforeUnload(event: BeforeUnloadEvent) {
            event.preventDefault()
            event.returnValue = true
        }
        function onHide() {
            if (document.hidden) save()
        }
        document.addEventListener("visibilitychange", onHide)
        window.addEventListener("beforeunload", beforeUnload)
        window.addEventListener("online", save)
        return () => {
            document.removeEventListener("visibilitychange", onHide)
            window.removeEventListener("beforeunload", beforeUnload)
            window.removeEventListener("online", save)
        }
    }, [dirty, save])
    return {
        conflict,
        resolve,
        savedAt,
        storageFailed,
        answers,
        update,
        attach,
        remove,
        flush,
        save,
        state,
        uploads,
        setUploads,
        blocker,
    }
}
