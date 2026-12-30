import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { LoaderCircle, Mic, Paperclip, Square, X } from "lucide-react"
import { practiceApi, type Draft } from "@/entities/practice/api"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"

type Props = {
    audio: boolean
    draft?: Draft
    attach: (ids: string[], names: string[]) => void
    remove: (index: number) => void
    pending: (delta: number) => void
}

export function AnswerFiles({ audio, draft, attach, remove, pending }: Props) {
    const { t } = useTranslation()
    const [busy, setBusy] = useState(false)
    const [requesting, setRequesting] = useState(false)
    const requestId = useRef(0)
    const [recording, setRecording] = useState(false)
    const [error, setError] = useState("")
    const recorder = useRef<MediaRecorder | null>(null)
    const mounted = useRef(true)
    useEffect(() => {
        mounted.current = true
        return () => {
            mounted.current = false
            const current = recorder.current
            if (current) {
                current.onstop = null
                current.stream.getTracks().forEach((track) => track.stop())
            }
        }
    }, [])
    async function upload(files: File[]) {
        setError("")
        setBusy(true)
        pending(1)
        try {
            const ids = await practiceApi.upload(files)
            if (mounted.current)
                attach(
                    ids,
                    files.map((file) => file.name),
                )
        } catch {
            setError("attempt.uploadFail")
        } finally {
            setBusy(false)
            pending(-1)
        }
    }
    function cancelRequest() {
        requestId.current++
        setRequesting(false)
        pending(-1)
    }
    async function record() {
        setError("")
        setRequesting(true)
        const id = ++requestId.current
        pending(1)
        let stream: MediaStream | undefined
        try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            if (!mounted.current || id !== requestId.current) {
                stream.getTracks().forEach((track) => track.stop())
                return
            }
            const current = new MediaRecorder(stream)
            recorder.current = current
            const chunks: Blob[] = []
            current.ondataavailable = (e) => {
                if (e.data.size) chunks.push(e.data)
            }
            current.onstop = () => {
                current.stream.getTracks().forEach((track) => track.stop())
                recorder.current = null
                pending(-1)
                setRecording(false)
                if (!chunks.length) {
                    setError("attempt.micFail")
                    return
                }
                const format = current.mimeType.split(";")[0] || chunks[0].type
                const ext = format.includes("mp4") ? "m4a" : format.includes("ogg") ? "ogg" : "webm"
                void upload([new File(chunks, "audio." + ext, { type: format })])
            }
            current.start()
            setRecording(true)
        } catch {
            stream?.getTracks().forEach((track) => track.stop())
            if (id !== requestId.current || !mounted.current) return
            pending(-1)
            setError("attempt.micFail")
        } finally {
            if (mounted.current && id === requestId.current) setRequesting(false)
        }
    }
    return (
        <div className="space-y-2">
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
            <div className="flex flex-wrap items-center gap-3">
                {requesting && (
                    <>
                        <span className="text-sm text-muted-foreground">{t("attempt.requestMic")}</span>
                        <Button variant="outline" size="sm" onClick={cancelRequest}>
                            {t("practice.cancel")}
                        </Button>
                    </>
                )}
                {audio && !requesting && typeof MediaRecorder !== "undefined" && (
                    <Button
                        size="sm"
                        disabled={busy}
                        variant={recording ? "destructive" : "outline"}
                        onClick={() => (recording ? recorder.current?.stop() : record())}
                    >
                        {recording ? <Square /> : <Mic />}
                        {t(recording ? "attempt.stop" : "attempt.record")}
                    </Button>
                )}
                {busy ? (
                    <span className="flex items-center gap-2 text-sm">
                        <LoaderCircle className="size-4 animate-spin" />
                        {t("practice.saving")}
                    </span>
                ) : (
                    !recording &&
                    !requesting && (
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded py-1 text-sm font-medium text-accent-foreground hover:underline focus-within:ring">
                            <Paperclip className="size-4" />
                            {t(audio ? "attempt.audioFile" : "practice.attach")}
                            <input
                                className="sr-only"
                                type="file"
                                multiple
                                accept={audio ? "audio/*" : undefined}
                                onChange={(event) => {
                                    const files = Array.from(event.target.files ?? [])
                                    if (files.length) void upload(files)
                                    event.target.value = ""
                                }}
                            />
                        </label>
                    )
                )}
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {t(error)}
                </p>
            )}
        </div>
    )
}
