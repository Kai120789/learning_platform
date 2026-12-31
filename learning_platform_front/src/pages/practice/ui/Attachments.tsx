import { usePracticeFiles } from "@/entities/practice/usePracticeFiles"
import { Recorder } from "./Recorder"
import { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"
import { Paperclip, X } from "lucide-react"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"

export function Attachments({
    recording,
    ids,
    files,
    setFiles,
    setIDs,
}: {
    recording: (value: boolean) => void
    ids: string[]
    files: File[]
    setFiles: React.Dispatch<React.SetStateAction<File[]>>
    setIDs: (ids: string[]) => void
}) {
    const { validate, hint, warning } = usePracticeFiles("item")
    const { t } = useTranslation()
    function add(input: File[]) {
        const accepted = validate(input)
        if (accepted.length) setFiles((prev) => [...prev, ...accepted])
    }
    const attachments = [
        ...ids.map((id, i) => ({
            file: undefined,
            name: t("practice.file") + " " + (i + 1),
            url: getMediaObjectUrl(id),
            remove: () => setIDs(ids.filter((x) => x !== id)),
        })),
        ...files.map((file, i) => ({
            file,
            name: file.name,
            url: null,
            remove: () => setFiles(files.filter((_, n) => n !== i)),
        })),
    ]
    return (
        <div className="space-y-2">
            {attachments.map(({ name, url, remove, file }, i) => (
                <div className="flex items-center gap-2 rounded-lg border px-3 py-1.5" key={i}>
                    <Paperclip className="size-4 shrink-0 text-muted-foreground" />
                    {url ? (
                        <a
                            className="truncate text-accent-foreground hover:underline"
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {name}
                        </a>
                    ) : file && /^(audio|video|image)\//.test(file.type) ? (
                        <LocalMedia file={file} />
                    ) : (
                        <span className="truncate">{name}</span>
                    )}
                    <Button
                        className="ml-auto"
                        variant="ghost"
                        size="icon-xs"
                        type="button"
                        aria-label={t("practice.delete") + " " + name}
                        onClick={remove}
                    >
                        <X />
                    </Button>
                </div>
            ))}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Recorder
                    teacher
                    pending={(delta) => recording(delta > 0)}
                    onFile={(file) => add([file])}
                />
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-accent-foreground focus-within:ring">
                    <Paperclip className="size-4" />
                    {t("practice.attach")}
                    <input
                        type="file"
                        multiple
                        className="sr-only"
                        onChange={(e) => {
                            add(Array.from(e.target.files ?? []))
                            e.target.value = ""
                        }}
                    />
                </label>
                <span className="text-xs text-muted-foreground">{hint}</span>
            </div>
            {warning && <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">{warning}</p>}
        </div>
    )
}

function LocalMedia({ file }: { file: File }) {
    const preview = useCallback(
        (element: HTMLImageElement | HTMLMediaElement | null) => {
            if (!element) return
            const url = URL.createObjectURL(file)
            element.src = url
            return () => URL.revokeObjectURL(url)
        },
        [file],
    )
    if (file.type.startsWith("image/"))
        return <img ref={preview} className="h-16 max-w-[75%] object-contain" alt={file.name} />
    if (file.type.startsWith("audio/"))
        return <audio controls aria-label={file.name} ref={preview} className="min-w-0 h-10 flex-1" />
    return <video controls playsInline ref={preview} className="min-w-0 max-h-36 flex-1" />
}

// Media keys have no extension. Let the browser determine the format.
export function PromptFile({ id, index }: { id: string; index: number }) {
    const { t } = useTranslation()
    const src = getMediaObjectUrl(id)
    const [type, setType] = useState<"detect" | "audio" | "image" | "video" | "file">("detect")
    if (!src) return null
    const title = t("practice.file") + " " + (index + 1)
    return (
        <div className="min-w-0 max-w-full space-y-1">
            {type === "image" ? (
                <img
                    src={src}
                    alt={title}
                    loading="lazy"
                    onError={() => setType("file")}
                    className="max-h-96 rounded-lg object-contain"
                />
            ) : type === "audio" ? (
                <audio aria-label={title} controls className="h-10 max-w-full" src={src} />
            ) : (
                type !== "file" && (
                    <video
                        controls
                        playsInline
                        aria-label={title}
                        className={type === "detect" ? "hidden" : "max-h-96 max-w-full rounded-lg"}
                        src={src}
                        preload="metadata"
                        onLoadedMetadata={(e) => setType(e.currentTarget.videoWidth ? "video" : "audio")}
                        onError={() => setType("image")}
                    />
                )
            )}
            <a
                href={src}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-accent-foreground hover:underline"
            >
                <Paperclip className="size-4" />
                {title}
            </a>
        </div>
    )
}
