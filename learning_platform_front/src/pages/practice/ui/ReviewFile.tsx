import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Paperclip } from "lucide-react"
import { ReviewPhoto, type PhotoProps } from "./ReviewPhoto"
import { ReviewPdf } from "./ReviewPdf"

function fileType(name: string, mime = "") {
    if (mime.startsWith("image/") || /\.(png|jpe?g|jfif|webp|avif|gif|bmp|heic|heif|svg)$/i.test(name))
        return "image"
    if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|opus|flac|weba)$/i.test(name)) return "audio"
    if (mime.startsWith("video/") || /\.(mp4|mov|webm|m4v|ogv)$/i.test(name)) return "video"
    if (mime === "application/pdf" || /\.pdf$/i.test(name)) return "pdf"
    if (mime.startsWith("text/") || /\.(txt|md|csv)$/i.test(name)) return "text"
}

export function ReviewFile({ audio, ...props }: PhotoProps & { audio?: boolean }) {
    const { t } = useTranslation()
    const { url, name, objects } = props
    const [type, setType] = useState(() => (audio ? "audio" : objects.length ? "image" : fileType(name)))
    const [text, setText] = useState<string>()
    const [failed, setFailed] = useState(false)
    // Older answers may have only a storage key, without the original filename.
    useEffect(() => {
        if (type && type !== "text") return
        const controller = new AbortController()
        const { signal } = controller
        async function read() {
            const response = await fetch(url, { method: type ? "GET" : "HEAD", signal, credentials: "omit" })
            if (!response.ok) throw new Error()
            if (type === "text") {
                setText(await response.text())
            } else {
                const mime = response.headers.get("content-type")?.split(";")[0] ?? ""
                const detected = fileType("", mime)
                if (detected) setType(detected)
                else if (!mime || mime === "application/octet-stream") setType("image")
                else setFailed(true)
            }
        }
        read().catch(() => {
            if (signal.aborted) return
            if (type) setFailed(true)
            else setType("image")
        })
        return () => controller.abort()
    }, [type, url])

    const link = (
        <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-w-0 max-w-full items-center gap-2 text-sm text-accent-foreground hover:underline"
        >
            <Paperclip className="size-4 shrink-0" />
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
        </a>
    )
    if (type === "image") return <ReviewPhoto {...props} link={link} />
    const player = {
        src: url,
        controls: true,
        "aria-label": name,
        preload: "metadata",
        onError: () => setFailed(true),
    }
    return (
        <div className="min-w-0 space-y-2 text-sm">
            {link}
            {failed ? (
                <p className="text-muted-foreground">{t("practice.previewFailed")}</p>
            ) : type === "pdf" ? (
                <ReviewPdf url={url} />
            ) : type === "audio" ? (
                <audio {...player} className="h-10 w-full" />
            ) : type === "video" ? (
                <video
                    {...player}
                    playsInline
                    className="mx-auto max-w-full rounded-lg"
                    onLoadedMetadata={(e) => {
                        if (!e.currentTarget.videoWidth) setType("audio")
                    }}
                />
            ) : text !== undefined ? (
                <pre className="rounded-lg border bg-surface-2 p-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {text}
                </pre>
            ) : (
                <p className="text-muted-foreground">{t("practice.previewLoading")}</p>
            )}
        </div>
    )
}
