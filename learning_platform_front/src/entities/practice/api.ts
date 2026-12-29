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
    return (item.practice_item_medias ?? item.practice_template_item_medias ?? []).map((m) => m.media_object_id)
}
export type Title = { title: string; description: string | null }
export type Practice = Title & {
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
    score: number | null
    last_attempt_status: "IN_PROGRESS" | "SUBMITTED" | "CHECKED" | "RETURNED" | null
}
const base = import.meta.env.VITE_SERVER_ENDPOINT + "/api/practice"
export const listPath = (template: boolean) => (template ? "/template" : "/tutor")
export const detailPath = (template: boolean, id: number) => (template ? "/template/" : "/") + id
export const detailLink = (template: boolean, id: number) => "/homework/" + id + (template ? "?template=1" : "")
export const listLink = (template: boolean) => (template ? "/homework?template=1" : "/homework")
export const practiceApi = {
    async read<T>(path: string, signal: AbortSignal) {
        return (await $api.get<T>(base + path, { signal })).data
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
    async upload(files: File[]) {
        const body = new FormData()
        files.forEach((file) => body.append("files", file))
        const ids = (await $api.post<string[]>(base + "/media", body)).data
        if (!Array.isArray(ids) || ids.length !== files.length || ids.some((id) => !id))
            throw new Error("Invalid media response")
        return ids
    },
}
