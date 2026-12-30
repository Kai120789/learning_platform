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

export function useAnswers(session: Session, disabled: boolean) {
    const { practice, attempt } = session
    const [answers, setAnswers] = useState(() => initialAnswers(session.attempt))
    const current = useRef(answers)
    const pending = useRef(new Map<number, Draft>())
    const revision = useRef(attempt.revision)
    const inflight = useRef<Promise<number> | null>(null)
    const [state, setState] = useState<"saved" | "saving" | "error">("saved")
    const [uploads, setUploads] = useState(0)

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
            }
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
    }, [practice.id, attempt.id])

    const save = useCallback(() => {
        void flush().catch(() => {})
    }, [flush])
    function update(id: number, patch: Answer, media?: string[]) {
        const previous = current.current[id]
        const draft: Draft = {
            practice_item_id: id,
            answer: { ...previous?.answer, ...patch },
            media_object_ids: media ?? previous?.media_object_ids ?? [],
        }
        current.current = { ...current.current, [id]: draft }
        pending.current.set(id, draft)
        setAnswers(current.current)
        save()
    }
    function attach(id: number, ids: string[], names: string[]) {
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
    return { answers, update, attach, remove, flush, save, state, uploads, setUploads, blocker }
}
