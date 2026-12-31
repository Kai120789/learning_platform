import { UploadProgress } from "@/shared/ui/UploadProgress"
import { usePracticeUpload } from "@/entities/practice/usePracticeUpload"
import { isAxiosError, isCancel } from "axios"
import { PromptEditor } from "./PromptEditor"
import type { EditorView } from "@codemirror/view"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { TextCursorInput, Eye, RotateCcw, LoaderCircle } from "lucide-react"
import { editGaps, gapContent, isGap, marker, readGaps, readPairs } from "@/entities/practice/questions"
import { mediaIDs, practiceApi, type Item, type Kind, type Grading } from "@/entities/practice/api"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { AnswerFields, MatchFields } from "./AnswerFields"
import { GapFields } from "./GapFields"
import { QuestionView } from "./QuestionView"
import { useConfirm } from "@/shared/ui/confirmContext"
import { QuestionType } from "./QuestionType"
import { Attachments } from "./Attachments"

function defaultGrade(kind: Kind): Grading {
    if (kind === "THEORY" || kind === "RATING") return "NONE"
    return kind === "OPEN_ANSWER" || kind === "AUDIO_ANSWER" ? "MANUAL" : "AUTO"
}
export function ItemEditor({
    path,
    item,
    started,
    checkAttempts,
    close,
    reload,
}: {
    path: string
    item?: Item
    started: boolean
    checkAttempts: () => void
    close: () => void
    reload: (created?: Item) => void
}) {
    const { t } = useTranslation()
    const initial = item?.content ?? {}
    const [kind, setKind] = useState<Kind>(item?.type ?? "SELECT_ONE")
    const [grade, setGrade] = useState<Grading>(item?.grading_type ?? defaultGrade(kind))
    const [score, setScore] = useState(item ? String(item.max_score ?? "") : "1")
    const [text, setText] = useState(String(initial.text ?? ""))
    const [answer, setAnswer] = useState(String(initial.answer ?? ""))
    const [options, setOptions] = useState<string[]>(
        Array.isArray(initial.options) ? initial.options.map(String) : ["", ""],
    )
    const [correct, setCorrect] = useState<number[]>(
        Array.isArray(initial.correct) ? initial.correct.map(Number) : [],
    )

    const [pairs, setPairs] = useState(() =>
        item?.type === "MATCHING" && readPairs(initial).length
            ? readPairs(initial)
            : [
                  ["", ""],
                  ["", ""],
              ],
    )
    const [gaps, setGaps] = useState(() => readGaps(initial))
    const [active, setActive] = useState(0)
    const [showPreview, setShowPreview] = useState(false)
    const [reset, setReset] = useState(0)
    const prompt = useRef<EditorView>(null)
    const [ids, setIDs] = useState(item ? mediaIDs(item) : [])
    const [files, setFiles] = useState<File[]>([])
    const [recording, setRecording] = useState(false)
    const [busy, setBusy] = useState(false)
    const { send, transfer, cancelUpload } = usePracticeUpload()
    const [cancelled, setCancelled] = useState(false)
    const [error, setError] = useState("")
    const choice = kind === "SELECT_ONE" || kind === "SELECT_MANY"
    const gap = isGap(kind)
    const match = kind === "MATCHING"
    const list = choice || kind === "ORDERING"
    const single = kind === "TEXT_INPUT" || kind === "NUMBER_INPUT"

    const select = kind === "FILL_GAPS_SELECT"
    const preview = { text, options, correct, answer, ...(gap ? gapContent(gaps, select) : { pairs }) }

    const confirm = useConfirm()
    const draft = JSON.stringify({ kind, grade, score, text, answer, options, correct, pairs, gaps, ids })
    const [original] = useState(draft)
    async function cancel() {
        if (busy) return
        if (
            (original !== draft || files.length) &&
            !(await confirm({
                title: t("practice.discardTitle"),
                description: t("practice.discardHint"),
                confirmText: t("practice.discard"),
                cancelText: t("practice.keep"),
                tone: "danger",
            }))
        )
            return
        close()
    }

    function editText(value: string, caret: number) {
        setError("")
        if (value.split(marker).length !== text.split(marker).length) {
            const next = editGaps(text, value, gaps, caret)
            setGaps(next)
            const beforeCaret = value.slice(0, caret).split(marker).length - 1
            const index = next.length > gaps.length ? beforeCaret - 1 : beforeCaret
            setActive(Math.max(0, Math.min(next.length - 1, index)))
        }
        setText(value)
    }

    function replace(from: number, to: number, value: string) {
        prompt.current?.dispatch({
            changes: { from, to, insert: value },
            selection: { anchor: from + value.length },
            scrollIntoView: true,
        })
        prompt.current?.focus()
    }

    function insertGap() {
        const input = prompt.current
        if (!input) return
        const { from: start, to: end } = input.state.selection.main
        const part = text.slice(start, end)
        if (part.includes("$")) return
        const word = part.trim()
        const from = word ? start + part.indexOf(word) : start
        const to = from + word.length
        const positions = Array.from(text.matchAll(/___/g), (m) => m.index)
        const overlap = positions.findIndex((pos) => pos < to && pos + marker.length > from)
        if (overlap >= 0) {
            setActive(overlap)
            return
        }
        const index = positions.filter((pos) => pos < from).length
        replace(from, to, marker)
        setGaps([...gaps.slice(0, index), [word, ""], ...gaps.slice(index)])
        setActive(index)
    }

    function removeGap() {
        const from = text
            .split(marker)
            .slice(0, active + 1)
            .join(marker).length
        replace(from, from + marker.length, gaps[active][0].replaceAll(marker, ""))
        setGaps(gaps.filter((_, i) => i !== active))
        setActive(Math.max(0, active - 1))
    }

    async function submit(e: React.FormEvent) {
        e.preventDefault()
        if (busy || started || recording) return
        if (!text.trim()) {
            prompt.current?.focus()
            setError("missingText")
            return
        }
        if (choice && grade === "AUTO" && !correct.length) {
            document.querySelector<HTMLInputElement>('#question-editor input[name="correct"]')?.focus()
            setError("correctHint")
            return
        }

        if (gap) {
            if (!gaps.length || gaps.length !== text.split(marker).length - 1) {
                setError("gapHelp")
                prompt.current?.focus()
                return
            }
            const invalid = gaps.findIndex((row) => (select ? row : row.slice(0, 1)).some((v) => !v.trim()))
            const duplicate = select
                ? gaps.findIndex((row) => new Set(row.map((v) => v.trim())).size !== row.length)
                : -1
            if (invalid >= 0 || duplicate >= 0) {
                requestAnimationFrame(() =>
                    document
                        .querySelector<HTMLElement>("#question-editor [aria-pressed=true]")
                        ?.scrollIntoView({ block: "center" }),
                )
                setActive(invalid >= 0 ? invalid : duplicate)
                setError(invalid >= 0 ? "completeGap" : "duplicateGap")
                return
            }
        }
        const content: Record<string, unknown> = {
            ...(item?.type === kind ? initial : {}),
            text: text.trim(),
        }
        if (list) content.options = options.map((x) => x.trim())
        if (choice) content.correct = correct
        if (single)
            content.answer =
                kind === "NUMBER_INPUT" && answer.trim()
                    ? Number(answer.trim().replace(",", "."))
                    : answer.trim()
        if (gap) Object.assign(content, gapContent(gaps, select))
        if (match) content.pairs = pairs.map((row) => row.map((x) => x.trim()))
        setError("")
        setBusy(true)
        setCancelled(false)
        let media = ids
        if (files.length) {
            try {
                for (const [index, file] of files.entries()) {
                    media = media.concat(await send(file, index, files.length))
                    setIDs(media)
                    setFiles((prev) => prev.slice(1))
                }
            } catch (error) {
                if (isCancel(error)) setCancelled(true)
                else setError(isAxiosError(error) && error.response?.status === 413 ? "serverTooLarge" : "uploadFailure")
                setBusy(false)
                return
            }
        }
        try {
            const result = await practiceApi.saveItem(path, item?.id, {
                type: kind,
                grading_type: grade,
                max_score: grade === "NONE" || !score ? null : Number(score),
                content,
                media_object_ids: media,
            })
            close()
            reload(item ? undefined : result.data)
        } catch {
            setError("failure")
            checkAttempts()
        } finally {
            setBusy(false)
        }
    }
    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) void cancel()
            }}
        >
            <DialogContent
                aria-describedby={undefined}
                className="[&>[data-slot=dialog-close]]:top-3 flex max-h-[94dvh] sm:min-h-[min(520px,94dvh)] min-w-0 flex-col gap-0 overflow-hidden p-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:max-w-full max-sm:rounded-none sm:max-w-[min(720px,94vw)] lg:max-w-[min(1080px,95vw)]"
            >
                <DialogHeader className="py-4 pr-12 pl-5 sm:pl-6">
                    <DialogTitle>{t(item ? "practice.editItem" : "practice.newItem")}</DialogTitle>
                </DialogHeader>
                <div className="grid min-h-0 min-w-0 flex-auto grid-cols-1 overflow-y-auto overscroll-contain lg:grid-cols-[1.12fr_1fr]">
                    <form
                        id="question-editor"
                        autoComplete="off"
                        onSubmit={submit}
                        className={cn("min-w-0 p-5 sm:p-6", showPreview && "max-lg:hidden")}
                    >
                        <fieldset disabled={busy} className="min-w-0 space-y-5">
                            <div className="grid min-w-0 gap-2">
                                <span className="font-medium">{t("practice.type")}</span>
                                <QuestionType
                                    kind={kind}
                                    onChange={(next) => {
                                        setKind(next)
                                        setGrade(defaultGrade(next))
                                        if (
                                            next === "NUMBER_INPUT" &&
                                            !Number.isFinite(Number(answer.replace(",", ".")))
                                        )
                                            setAnswer("")
                                        if (next === "SELECT_ONE") setCorrect(correct.slice(0, 1))
                                        setError("")
                                    }}
                                />
                            </div>
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                    <span className="font-medium">{t("practice.prompt")}</span>
                                    {gap && (
                                        <Button
                                            variant="secondary"
                                            type="button"
                                            className="text-accent-foreground"
                                            size="sm"
                                            onMouseDown={(e) => e.preventDefault()}
                                            onClick={insertGap}
                                        >
                                            <TextCursorInput />
                                            {t("practice.insertGap")}
                                        </Button>
                                    )}
                                </div>
                                <PromptEditor
                                    editorRef={prompt}
                                    value={text}
                                    disabled={busy}
                                    change={editText}
                                    onCaret={(caret) => {
                                        if (!gap) return
                                        const index = Array.from(text.matchAll(/___/g)).findIndex(
                                            (m) => caret >= m.index && caret <= m.index + marker.length,
                                        )
                                        if (index >= 0) setActive(index)
                                    }}
                                    className={cn(
                                        "[--prompt-height:84px]",
                                        kind === "THEORY" && "[--prompt-height:14rem]",
                                        (kind === "OPEN_ANSWER" || kind === "AUDIO_ANSWER") &&
                                            "[--prompt-height:8rem]",
                                    )}
                                    placeholder={t(gap ? "practice.gapSample" : "practice.promptHint")}
                                >
                                    {gap && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            type="button"
                                            onClick={() => {
                                                const lines = text.split("\n")
                                                const numbered = lines
                                                    .filter((line) => line.trim())
                                                    .every((line) => /^\d+[.)]\s+/.test(line))
                                                let index = 0
                                                setText(
                                                    lines
                                                        .map((line) =>
                                                            !line.trim()
                                                                ? line
                                                                : numbered
                                                                  ? line.replace(/^\d+[.)]\s+/, "")
                                                                  : ++index +
                                                                    ". " +
                                                                    line.replace(/^\d+[.)]\s+/, ""),
                                                        )
                                                        .join("\n"),
                                                )
                                            }}
                                        >
                                            {t("exercise.number")}
                                        </Button>
                                    )}
                                </PromptEditor>
                                {gap && (
                                    <p className="text-[13px] leading-5 text-muted-foreground">
                                        {t("practice.gapHelp")}
                                    </p>
                                )}
                            </div>
                            {list && (
                                <AnswerFields
                                    kind={kind}
                                    options={options}
                                    setOptions={setOptions}
                                    correct={correct}
                                    setCorrect={(next) => {
                                        setCorrect(next)
                                        setError("")
                                    }}
                                />
                            )}
                            {match && <MatchFields pairs={pairs} update={setPairs} />}
                            {gap && (
                                <GapFields
                                    gaps={gaps}
                                    active={active}
                                    activate={setActive}
                                    select={select}
                                    remove={removeGap}
                                    update={(row) => {
                                        setGaps(gaps.map((r, i) => (i === active ? row : r)))
                                        setError("")
                                    }}
                                />
                            )}
                            {single && (
                                <label className="grid gap-1.5">
                                    {t("practice.correct")}
                                    <Input
                                        required={grade === "AUTO"}
                                        type="text"
                                        inputMode={kind === "NUMBER_INPUT" ? "decimal" : undefined}
                                        pattern={
                                            kind === "NUMBER_INPUT"
                                                ? String.raw`[+\-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)`
                                                : String.raw`.*\S.*`
                                        }
                                        title={
                                            kind === "NUMBER_INPUT" ? t("exercise.numberFormat") : undefined
                                        }
                                        value={answer}
                                        onChange={(e) => setAnswer(e.target.value)}
                                    />
                                </label>
                            )}
                            {kind === "RATING" && (
                                <p className="text-muted-foreground">{t("practice.ratingHint")}</p>
                            )}
                            <Attachments
                                recording={setRecording}
                                ids={ids}
                                files={files}
                                setFiles={setFiles}
                                setIDs={setIDs}
                            />
                        </fieldset>
                    </form>
                    <aside
                        className={cn(
                            "min-w-0 lg:bg-muted/50 lg:border-l",
                            showPreview && "max-lg:bg-muted/50",
                        )}
                    >
                        <div className="space-y-5 lg:sticky lg:top-0 lg:p-6">
                            <div className={cn("space-y-2 max-lg:p-5", !showPreview && "max-lg:hidden")}>
                                <div className="flex h-5 items-center justify-between gap-2">
                                    <h3 className="flex items-center gap-2 font-medium">
                                        <Eye className="size-4 text-accent-foreground" />
                                        {t("practice.preview")}
                                    </h3>
                                    <Button
                                        type="button"
                                        size="icon-xs"
                                        variant="ghost"
                                        aria-label={t("practice.reset")}
                                        title={t("practice.reset")}
                                        onClick={() => setReset((n) => n + 1)}
                                    >
                                        <RotateCcw />
                                    </Button>
                                </div>
                                <div className="rounded-xl border bg-card p-4 sm:p-5 lg:max-h-[min(50dvh,410px)] lg:overflow-y-auto">
                                    <QuestionView
                                        activeGap={active}
                                        onGapFocus={setActive}
                                        key={kind + reset}
                                        kind={kind}
                                        content={preview}
                                        preview
                                    />
                                </div>
                            </div>
                            <div
                                className={cn(
                                    "max-lg:px-5 max-lg:pb-5 sm:max-lg:px-6",
                                    showPreview && "max-lg:hidden",
                                )}
                            >
                                <fieldset disabled={busy} className="min-w-0 empty:hidden">
                                    {kind !== "THEORY" && (
                                        <div className="flex items-end gap-3">
                                            <label className="grid min-w-0 flex-1 gap-2 font-medium">
                                                {t("practice.grading")}
                                                <NativeSelect
                                                    form="question-editor"
                                                    value={grade}
                                                    onChange={(e) => setGrade(e.target.value as Grading)}
                                                >
                                                    {(["AUTO", "MANUAL", "NONE"] as const)
                                                        .filter(
                                                            (v) =>
                                                                v !== "AUTO" || defaultGrade(kind) === "AUTO",
                                                        )
                                                        .map((v) => (
                                                            <option key={v} value={v}>
                                                                {t("practice." + v)}
                                                            </option>
                                                        ))}
                                                </NativeSelect>
                                            </label>
                                            {grade !== "NONE" && (
                                                <label className="grid w-20 gap-2 font-medium">
                                                    {t("practice.score")}
                                                    <Input
                                                        form="question-editor"
                                                        type="number"
                                                        value={score}
                                                        required={grade === "AUTO"}
                                                        min={1}
                                                        onChange={(e) => setScore(e.target.value)}
                                                    />
                                                </label>
                                            )}
                                        </div>
                                    )}
                                </fieldset>
                                {kind !== "THEORY" && (
                                    <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
                                        {t("exercise.grade" + grade)}
                                    </p>
                                )}
                            </div>
                        </div>
                    </aside>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                    {transfer && (
                        <div className="mr-auto min-w-0 flex-1 max-md:basis-full md:mr-5">
                            <UploadProgress {...transfer} onCancel={cancelUpload} />
                        </div>
                    )}
                    {cancelled && files.length > 0 && (
                        <p role="status" className="mr-auto text-sm text-muted-foreground">{t("fileUpload.cancelled")}</p>
                    )}
                    {(started || error) && (
                        <p className="mr-auto max-sm:w-full text-destructive" role="alert">
                            {t(started ? "practice.itemsLocked" : "practice." + error)}
                        </p>
                    )}
                    <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        className={showPreview ? "hidden" : "mr-auto lg:hidden sm:w-auto sm:px-3"}
                        aria-label={t("practice.previewShort")}
                        title={t("practice.previewShort")}
                        aria-pressed={showPreview}
                        onClick={() => setShowPreview(!showPreview)}
                    >
                        <Eye />
                        <span className="hidden sm:inline">{t("practice.previewShort")}</span>
                    </Button>
                    {showPreview && (
                        <Button type="button" className="lg:hidden" onClick={() => setShowPreview(false)}>
                            {t("practice.toEditor")}
                        </Button>
                    )}
                    <Button
                        type="button"
                        className={showPreview ? "max-lg:hidden" : ""}
                        variant="outline"
                        disabled={busy}
                        onClick={cancel}
                    >
                        {t("practice.cancel")}
                    </Button>
                    <Button
                        type="submit"
                        className={showPreview ? "max-lg:hidden" : ""}
                        form="question-editor"
                        disabled={busy || started || recording}
                    >
                        {busy && !transfer && <LoaderCircle className="motion-safe:animate-spin" />}
                        {t(busy && !transfer ? "practice.saving" : "practice.save")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
