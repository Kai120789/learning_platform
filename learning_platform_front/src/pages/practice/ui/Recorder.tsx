import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Mic, Square } from "lucide-react"
import { Button } from "@/shared/ui/button"
export function Recorder({
    onFile,
    teacher = false,
    pending,
    busy = false,
}: {
    onFile: (f: File) => void
    pending: (delta: number) => void
    teacher?: boolean
    busy?: boolean
}) {
    const { t } = useTranslation()
    const [requesting, setRequesting] = useState(false)
    const requestId = useRef(0)
    const [recording, setRecording] = useState<MediaStream>()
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
                setRecording(undefined)
                if (!chunks.length) {
                    setError("attempt.micFail")
                    return
                }
                const format = current.mimeType.split(";")[0] || chunks[0].type
                const ext = format.includes("mp4") ? "m4a" : format.includes("ogg") ? "ogg" : "webm"
                onFile(new File(chunks, "audio." + ext, { type: format }))
            }
            current.start()
            setRecording(stream)
        } catch {
            stream?.getTracks().forEach((track) => track.stop())
            if (id !== requestId.current || !mounted.current) return
            pending(-1)
            setError("attempt.micFail")
        } finally {
            if (mounted.current && id === requestId.current) setRequesting(false)
        }
    }
    if (typeof MediaRecorder === "undefined") return null
    return (
        <div className="flex items-center flex-wrap gap-2">
            {requesting && (
                <>
                    <span className="text-sm text-muted-foreground">{t("attempt.requestMic")}</span>
                    <Button type="button" variant="outline" size="sm" onClick={cancelRequest}>
                        {t("practice.cancel")}
                    </Button>
                </>
            )}
            {!requesting && (
                <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    variant={recording ? "destructive" : "outline"}
                    onClick={() => (recording ? recorder.current?.stop() : record())}
                >
                    {recording ? <Square /> : <Mic />}
                    {t(recording ? "attempt.stop" : teacher ? "exercise.record" : "attempt.record")}
                </Button>
            )}
            {recording && <RecordingLevel stream={recording} />}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {t(error)}
                </p>
            )}
        </div>
    )
}

function RecordingLevel({ stream }: { stream: MediaStream }) {
    const { t } = useTranslation()
    const [elapsed, setElapsed] = useState(0)
    const meter = useRef<HTMLMeterElement>(null)
    useEffect(() => {
        const start = Date.now()
        let audio: AudioContext | undefined
        let analyser: AnalyserNode | undefined
        try {
            audio = new AudioContext()
            analyser = audio.createAnalyser()
            analyser.fftSize = 512
            audio.createMediaStreamSource(stream).connect(analyser)
        } catch {
            /* The recording can continue without a level indicator. */
        }
        const samples = new Uint8Array(512)
        const timer = window.setInterval(() => {
            setElapsed(Math.floor((Date.now() - start) / 1000))
            if (!analyser || !meter.current) return
            analyser.getByteTimeDomainData(samples)
            meter.current.value = Math.min(1, Math.max(...samples.map((v) => Math.abs(v - 128))) / 80)
        }, 125)
        return () => {
            clearInterval(timer)
            void audio?.close()
        }
    }, [stream])
    return (
        <span className="flex items-center gap-2 text-sm tabular-nums">
            {[Math.floor(elapsed / 60), elapsed % 60].map((v) => String(v).padStart(2, "0")).join(":")}
            <meter aria-label={t("exercise.level")} ref={meter} className="w-16" />
        </span>
    )
}
