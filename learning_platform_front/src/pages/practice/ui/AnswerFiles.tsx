import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { isAxiosError, isCancel } from "axios"
import { Paperclip, X } from "lucide-react"
import { UploadProgress } from "@/shared/ui/UploadProgress"
import { usePracticeUpload } from "@/entities/practice/usePracticeUpload"
import type { Draft } from "@/entities/practice/api"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { usePracticeFiles } from "@/entities/practice/usePracticeFiles"
import { Recorder } from "./Recorder"
import { Button } from "@/shared/ui/button"

type Props = {
    audio: boolean
    draft?: Draft
    attach: (ids: string[], names: string[]) => void
    remove: (index: number) => void
    pending: (delta: number) => void
}

export function AnswerFiles({ audio, draft, attach, remove, pending }: Props) {
    const { validate, hint, warning } = usePracticeFiles("answer")
    const { t } = useTranslation()
    const { send, transfer, cancelUpload } = usePracticeUpload()
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState<File[]>([])
    const [serverRejected, setServerRejected] = useState<string[]>([])
    const [recording, setRecording] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const mounted = useRef(true)
    useEffect(() => {
        mounted.current = true
        return () => {
            mounted.current = false
        }
    }, [])
    async function upload(input: File[], retry = false) {
        const files = retry ? input : validate(input)
        if (!retry) setServerRejected([])
        if (!files.length) return
        if (retry) setFailed((prev) => prev.filter((f) => f !== files[0]))
        else pending(files.length)
        setBusy(true)
        for (const [index, file] of files.entries()) {
            try {
                const ids = await send(file, index, files.length)
                if (!mounted.current) return
                attach(ids, [file.name])
                pending(-1)
            } catch (error) {
                if (!mounted.current) return
                if (isCancel(error)) {
                    pending(-1)
                } else if (isAxiosError(error) && error.response?.status === 413) {
                    setServerRejected((prev) => [...prev, file.name])
                    pending(-1)
                } else {
                    setFailed((prev) => [...prev, file])
                }
            }
        }
        setBusy(false)
    }
    useEffect(() => {
        const section = root.current?.closest("section")
        if (!section || audio || busy) return
        function paste(event: ClipboardEvent) {
            const files = Array.from(event.clipboardData?.files ?? [])
            if (!files.length || root.current?.closest("fieldset:disabled")) return
            event.preventDefault()
            void upload(files)
        }
        section.addEventListener("paste", paste)
        return () => section.removeEventListener("paste", paste)
    })
    return (
        <div ref={root} className="space-y-2">
            {draft?.media_object_ids.map((id, index) => {
                const url = getMediaObjectUrl(id) ?? undefined
                const label = draft.answer.filenames?.[index] ?? t("practice.file") + " " + (index + 1)
                return (
                    <div className="flex items-center gap-2 rounded-lg border px-3 py-2" key={id}>
                        {audio ? (
                            <audio
                                className="h-10 min-w-0 flex-1"
                                src={url}
                                controls
                                preload="metadata"
                                aria-label={label}
                            />
                        ) : (
                            <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="min-w-0 flex-1 truncate text-sm text-accent-foreground hover:underline"
                            >
                                {label}
                            </a>
                        )}
                        <Button
                            size="icon-xs"
                            variant="ghost"
                            aria-label={t("practice.delete") + " " + label}
                            onClick={() => remove(index)}
                        >
                            <X />
                        </Button>
                    </div>
                )
            })}
            {transfer && (
                <div className="rounded-lg border p-3">
                    <UploadProgress {...transfer} onCancel={cancelUpload} />
                </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {audio && (
                    <Recorder
                        busy={busy}
                        pending={(delta) => {
                            pending(delta)
                            setRecording(delta > 0)
                        }}
                        onFile={(file) => void upload([file])}
                    />
                )}
                {!busy && !recording && (
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded py-1 text-sm font-medium text-accent-foreground hover:underline focus-within:ring">
                        <Paperclip className="size-4" />
                        {t(audio ? "attempt.audioFile" : "practice.attach")}
                        <input
                            className="sr-only"
                            type="file"
                            multiple={!audio}
                            accept={audio ? "audio/*" : undefined}
                            onChange={(event) => {
                                const files = Array.from(event.target.files ?? [])
                                if (files.length) void upload(files)
                                event.target.value = ""
                            }}
                        />
                    </label>
                )}

                <span className="text-xs text-muted-foreground">
                    {hint}
                    {!audio && " · " + t("exercise.paste")}
                </span>
            </div>
            {warning && (
                <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">
                    {warning}
                </p>
            )}
            {serverRejected.length > 0 && (
                <p role="alert" className="text-sm text-destructive [overflow-wrap:anywhere]">
                    {t("practice.serverTooLarge")} {serverRejected.join(", ")}
                </p>
            )}
            {failed.map((file, i) => (
                <div role="alert" key={i} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-destructive" title={file.name}>
                        {t("attempt.uploadFail")} · {file.name}
                    </span>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void upload([file], true)}
                    >
                        {t("attempt.retry")}
                    </Button>
                    <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        aria-label={t("practice.delete") + " " + file.name}
                        onClick={() => {
                            pending(-1)
                            setFailed((prev) => prev.filter((_, index) => index !== i))
                        }}
                    >
                        <X />
                    </Button>
                </div>
            ))}
        </div>
    )
}
