export function getMediaObjectUrl(objectId: string): string | null {
    const base = import.meta.env.VITE_S3_URL ?? ""
    if (/^https?:\/\//i.test(objectId)) return objectId
    if (!base || !objectId) return null
    const key = objectId.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/")
    return `${base.replace(/\/$/, "")}/${key}`
}
