import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { uploadBoardMedia, type BoardItem } from "@/entities/board"
import { notificationActions } from "@/features/notifications"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"

const imageExtension = /\.(avif|bmp|gif|jpe?g|png|webp)$/i

function isBoardImage(file: File) {
    if (!file.type) return imageExtension.test(file.name)
    return file.type.startsWith("image/") && file.type !== "image/svg+xml"
}

async function getImageSize(file: File) {
    const previewUrl = URL.createObjectURL(file)
    try {
        const image = new Image()
        image.src = previewUrl
        await image.decode()
        const scale = Math.min(1, 320 / image.naturalWidth, 240 / image.naturalHeight)
        return {
            width: Math.max(1, Math.round(image.naturalWidth * scale)),
            height: Math.max(1, Math.round(image.naturalHeight * scale)),
        }
    } catch {
        return { width: 180, height: 120 }
    } finally {
        URL.revokeObjectURL(previewUrl)
    }
}

export function useBoardImageUpload(
    boardId: number,
    authorId: number,
    socketReady: boolean,
    addItems: (items: BoardItem[], selectAdded: boolean) => string[],
) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const session = useRef<AbortController | null>(null)
    const [uploading, setUploading] = useState(0)
    const [pending, setPending] = useState<BoardItem[]>([])

    useEffect(() => {
        const controller = new AbortController()
        session.current = controller
        return () => controller.abort()
    }, [])

    useEffect(() => {
        if (!socketReady || !pending.length) return
        const timer = window.setTimeout(() => {
            const sent = new Set(addItems(pending, false))
            if (sent.size) setPending(items => items.filter(item => !sent.has(item.object_id)))
        })
        return () => window.clearTimeout(timer)
    }, [socketReady, pending, addItems])

    const uploadImages = useCallback(async (files: File[], point: { x: number; y: number }) => {
        const signal = session.current?.signal
        if (!signal || signal.aborted) return
        const images = files.filter(isBoardImage)
        if (!images.length) {
            dispatch(notificationActions.addNotification({ type: "error", message: t("board.imageUpload.unsupported") }))
            return
        }
        if (!import.meta.env.VITE_S3_URL) {
            dispatch(notificationActions.addNotification({ type: "error", message: t("board.imageUpload.noStorageUrl") }))
            return
        }

        setUploading(count => count + 1)
        try {
            const [ids, sizes] = await Promise.all([
                uploadBoardMedia(boardId, images, signal),
                Promise.all(images.map(getImageSize)),
            ])
            if (signal.aborted) return
            const uploaded: BoardItem[] = ids.map((id, index) => {
                const url = getMediaObjectUrl(id)
                if (!url) throw new Error("Missing board image URL")
                const { width, height } = sizes[index]
                return {
                    object_id: crypto.randomUUID(),
                    author_id: authorId,
                    type: "IMAGE",
                    left: point.x - width / 2 + 24 * index,
                    top: point.y - height / 2 + 24 * index,
                    width,
                    height,
                    angle: 0,
                    image_url: new URL(url, window.location.origin).href,
                }
            })
            setPending(items => [...items, ...uploaded])
        } catch {
            if (!signal.aborted) {
                dispatch(notificationActions.addNotification({ type: "error", message: t("board.imageUpload.failed") }))
            }
        } finally {
            if (!signal.aborted) setUploading(count => count - 1)
        }
    }, [authorId, boardId, dispatch, t])

    return { uploadImages, isUploading: uploading > 0, isWaitingToSend: pending.length > 0 }
}
