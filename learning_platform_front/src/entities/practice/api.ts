import type { UserShortInfo } from "@/entities/user"
import { $api } from "@/app/providers/storeProvider/config/api"

export const types = [
    "THEORY",
    "SELECT_ONE",
    "SELECT_MANY",
    "TEXT_INPUT",
    "NUMBER_INPUT",
    "OPEN_ANSWER",
    "MATCHING",
    "FILL_GAPS_SELECT",
    "FILL_GAPS_INPUT",
    "ORDERING",
    "AUDIO_ANSWER",
    "RATING",
] as const
export type Kind = (typeof types)[number]
export type Grading = "AUTO" | "MANUAL" | "NONE"
export type Settings = {
    max_attempts: number | null
    attempt_duration_min: number | null
    shuffle_questions: boolean
    show_result: boolean
    show_answers: boolean
}
export type ItemInput = {
    type: Kind
    grading_type: Grading
    max_score: number | null
    content: Record<string, unknown>
    media_object_ids: string[]
}
type Attachment = { media_object_id: string }
export type Item = Omit<ItemInput, "media_object_ids"> & {
    id: number
    practice_item_medias?: Attachment[] | null
    practice_template_item_medias?: Attachment[] | null
}
export function mediaIDs(item: Item) {
    return (item.practice_item_medias ?? item.practice_template_item_medias ?? []).map(
        (m) => m.media_object_id,
    )
}
export type Title = { title: string; description: string | null; subject_id: number | null }
export type PracticeListData = { count: number; practices?: (Practice | Preview)[]; practice_templates?: Practice[] }
export type AttemptsPage<T> = { count: number; attempts: T[] }
export type StudentsPage = { count: number; students: Access[] }
export type Practice = Title & {
    has_attempts?: boolean
    id: number
    start_time?: string | null
    end_time?: string | null
    practice_settings?: Settings
    practice_items?: Item[] | null
    practice_template_items?: Item[] | null
}
export type Preview = Title & {
    practice_id: number
    items_count: number
    start_time: string | null
    access_end_time: string | null
    max_attempts: number | null
    additional_attempts: number
    used_attempts: number
    attempt_duration_min: number | null
    last_attempt_id: number | null
    score: number | null
    last_attempt_status: "IN_PROGRESS" | "SUBMITTED" | "CHECKED" | "RETURNED" | null
}
export type Access = {
    student?: UserShortInfo
    student_id: number
    access_end_time: string | null
    used_attempts_count: number
    additional_attempts_count: number
}

export type Answer = {
    selected?: number[]
    labels?: string[]
    value?: string | number
    gaps?: string[]
    pairs?: string[][]
    order?: string[]
    filenames?: string[]
}
export type Draft = { practice_item_id: number; answer: Answer; media_object_ids: string[] }
export type PendingAttempt = {
    student?: UserShortInfo
    subject_id: number | null
    practice_attempt_id: number
    practice_id: number
    practice_title: string
    student_id: number
    attempt_number: number
    submitted_at: string | null
}
export type Annotation = {
    id: string
    type: "rectangle" | "ellipse" | "pencil"
    color: string
    comment: string
    x: number
    y: number
    width: number
    height: number
    points?: [number, number][]
}
export type AnswerFile = Attachment & { id: number; annotations?: { objects: Annotation[] } }
export type ReviewEntry = {
    practice_item_id: number
    score: number
    review_comment: string
    media_reviews: { practice_attempt_answer_media_id: number; annotations: { objects: Annotation[] } }[]
}
export type Attempt = {
    student?: UserShortInfo
    student_id: number | null
    checked_at: string | null
    id: number
    status: NonNullable<Preview["last_attempt_status"]>
    attempt_number: number
    started_at: string
    expires_at: string | null
    submitted_at: string | null
    score: number | null
    comment: string | null
    revision: number
    questions_order: number[] | null
    answers:
        | (Omit<Draft, "media_object_ids"> & {
              score: number | null
              review_comment: string | null
              practice_attempt_answer_medias: AnswerFile[] | null
          })[]
        | null
}
export type Session = { serverOffset?: number; practice: Practice; attempt: Attempt }

const base = import.meta.env.VITE_SERVER_ENDPOINT + "/api/practice"
export const listPath = (template: boolean) => (template ? "/template" : "/tutor")
export const detailPath = (template: boolean, id: number) => (template ? "/template/" : "/") + id
export const practiceApi = {
    async read<T>(path: string, signal: AbortSignal) {
        const response = await $api.get<T>(base + path, { signal, timeout: 15000 })
        if (path.endsWith("/attempt/current") && response.data) {
            const date = Date.parse(response.headers.date)
            if (Number.isFinite(date)) return { ...response.data, serverOffset: date - Date.now() }
        }
        return response.data
    },
    async create(template: boolean, data: Title) {
        return (await $api.post<Practice>(base + (template ? "/template" : ""), data)).data
    },
    async copy(path: string, action: "duplicate" | "create-practice" | "save-as-template") {
        return (await $api.post<Practice>(base + path + "/" + action)).data
    },
    remove: (path: string) => $api.delete(base + path),
    removeMany: (template: boolean, ids: number[]) =>
        $api.delete(base + (template ? "/template" : ""), {
            data: template ? { practice_template_ids: ids } : { practice_ids: ids },
        }),
    update: (path: string, data: Title) => $api.patch(base + path, data),
    settings: (id: number, data: Settings) => $api.patch(base + "/" + id + "/settings", data),
    time: (id: number, start_time: string, end_time: string | null) =>
        $api.patch(base + "/" + id + "/time", { start_time, end_time }),
    saveItem: (path: string, id: number | undefined, data: ItemInput) =>
        id ? $api.put(base + path + "/item/" + id, data) : $api.post(base + path + "/item", data),
    duplicateItem: (path: string, id: number) => $api.post(base + path + "/item/" + id + "/duplicate"),
    reorder: (path: string, template: boolean, ids: number[]) =>
        $api.patch(
            base + path + "/item/reorder",
            template ? { practice_template_item_ids: ids } : { practice_item_ids: ids },
        ),
    grant: (id: number, student_ids: number[], group_id?: number) =>
        $api.post(base + "/" + id + "/access", { student_ids, group_id }),
    revoke: (id: number, student_ids: number[]) =>
        $api.delete(base + "/" + id + "/access", { data: { student_ids } }),
    deadline: (id: number, student: number, new_access_end_time: string | null) =>
        $api.patch(base + "/" + id + "/student/" + student + "/deadline", { new_access_end_time }),
    addAttempts: (id: number, student: number, added_additional_attempts: number) =>
        $api.post(base + "/" + id + "/student/" + student + "/additional-attempts", {
            added_additional_attempts,
        }),
    async start(id: number) {
        return (await $api.post<Session>(base + "/" + id + "/attempt")).data
    },
    async saveAnswers(id: number, attempt: number, revision: number, answers: Draft[]) {
        const path = base + "/" + id + "/attempt/" + attempt + "/answers"
        return (await $api.patch<{ revision: number }>(path, { revision, answers })).data.revision
    },
    async submit(id: number, attempt: number, revision: number) {
        const path = base + "/" + id + "/attempt/" + attempt + "/submit"
        return (await $api.post<Attempt>(path, { revision })).data
    },
    saveReview: (path: string, answer_reviews: ReviewEntry[]) =>
        $api.post(base + path + "/review", { answer_reviews }),
    updateReview: (path: string, answer_reviews: ReviewEntry[], comment: string) =>
        $api.patch(base + path + "/review", { answer_reviews, comment }),
    completeReview: (path: string, comment: string) =>
        $api.post(base + path + "/review/complete", { comment }),
    returnAttempt: (path: string, comment: string) => $api.post(base + path + "/return", { comment }),
    async upload(file: File, signal: AbortSignal, onProgress: (progress: number) => void) {
        const body = new FormData()
        body.append("files", file)
        const ids = (
            await $api.post<string[]>(base + "/media", body, {
                signal,
                onUploadProgress: ({ progress }) => onProgress(progress ?? 0),
            })
        ).data
        if (!Array.isArray(ids) || ids.length !== 1 || ids.some((id) => !id))
            throw new Error("Invalid media response")
        return ids
    },
}
