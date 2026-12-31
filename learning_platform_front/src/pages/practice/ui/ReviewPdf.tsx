import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import type { PDFDocumentProxy, PDFDocumentLoadingTask, RenderTask } from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?worker&url"

export function ReviewPdf({ url }: { url: string }) {
    const { t } = useTranslation()
    const [pdf, setPdf] = useState<PDFDocumentProxy | null>()
    useEffect(() => {
        let closed = false
        let task: PDFDocumentLoadingTask | undefined
        async function load() {
            const { getDocument, GlobalWorkerOptions } = await import("pdfjs-dist")
            if (closed) return
            GlobalWorkerOptions.workerSrc = workerUrl
            task = getDocument({ url, useWasm: false })
            const document = await task.promise
            if (!closed) setPdf(document)
        }
        load().catch(() => {
            if (!closed) setPdf(null)
        })
        return () => {
            closed = true
            void task?.destroy()
        }
    }, [url])
    if (!pdf)
        return (
            <p className="text-muted-foreground">
                {t(pdf === null ? "practice.previewFailed" : "practice.previewLoading")}
            </p>
        )
    return Array.from({ length: pdf.numPages }, (_, i) => <Page key={i} pdf={pdf} number={i + 1} />)
}

function Page({ pdf, number }: { pdf: PDFDocumentProxy; number: number }) {
    const { t } = useTranslation()
    const canvas = useRef<HTMLCanvasElement>(null)
    const [failed, setFailed] = useState(false)
    const label = t("practice.pdfPage", { page: number, total: pdf.numPages })
    // Keep the entire document in the page flow, but only rasterize nearby pages.
    useEffect(() => {
        const element = canvas.current
        if (!element || failed) return
        let render: RenderTask | undefined
        let visible = false
        const observer = new IntersectionObserver(
            async ([entry]) => {
                visible = entry.isIntersecting
                if (!visible) {
                    render?.cancel()
                    element.width = element.height = 0
                    return
                }
                try {
                    const page = await pdf.getPage(number)
                    if (!visible) return
                    const size = page.getViewport({ scale: 1 })
                    const scale = Math.min(
                        (element.clientWidth * Math.min(devicePixelRatio, 2)) / size.width,
                        2400 / Math.max(size.width, size.height),
                    )
                    const viewport = page.getViewport({ scale })
                    element.style.aspectRatio = size.width + " / " + size.height
                    element.width = Math.ceil(viewport.width)
                    element.height = Math.ceil(viewport.height)
                    render = page.render({ canvas: element, viewport })
                    await render.promise
                } catch (error) {
                    if (visible && !(error instanceof Error && error.name === "RenderingCancelledException"))
                        setFailed(true)
                }
            },
            { rootMargin: "700px" },
        )
        observer.observe(element)
        return () => {
            visible = false
            observer.disconnect()
            render?.cancel()
        }
    }, [pdf, number, failed])
    return (
        <figure>
            {failed ? (
                <p className="text-muted-foreground">{t("practice.previewFailed")}</p>
            ) : (
                <canvas
                    ref={canvas}
                    aria-label={label}
                    className="block aspect-[1/1.414] w-full rounded-lg border bg-white"
                />
            )}
            {pdf.numPages > 1 && (
                <figcaption className="mt-1 text-center text-xs text-muted-foreground">{label}</figcaption>
            )}
        </figure>
    )
}
