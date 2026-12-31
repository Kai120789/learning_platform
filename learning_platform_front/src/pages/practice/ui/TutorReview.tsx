import { useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
    Check,
    ChevronDown,
    CloudCheck,
    LoaderCircle,
    Minus,
    Plus,
    Pencil,
    RotateCcw,
    Send,
} from "lucide-react"
import { practiceApi, type Attempt, type Item } from "@/entities/practice/api"
import { orderQuestions } from "@/entities/practice/attemptQuestions"
import { initialAnswers } from "@/entities/practice/useAnswers"
import { focusQuestion } from "@/entities/practice/questions"
import { useReview } from "@/entities/practice/useReview"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"
import { Button } from "@/shared/ui/button"
import { ReviewText } from "./Formula"
import { useConfirm } from "@/shared/ui/confirmContext"
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogHeader,
    DialogDescription,
    DialogFooter,
} from "@/shared/ui/Dialog"
import { AttemptLayout } from "./AttemptLayout"
import { AttemptReview, Feedback } from "./AttemptReview"

type Props = { path: string; data: Attempt; prompts?: Item[] | null; reload: () => void }

export function TutorReview(props: Props) {
    const { t } = useTranslation()
    const { data, prompts } = props
    const [returning, setReturning] = useState(false)
    const [comment, setComment] = useState(data.comment ?? "")
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    async function sendBack() {
        setBusy(true)
        setFailed(false)
        try {
            await practiceApi.returnAttempt(props.path, comment)
            props.reload()
        } catch {
            setFailed(true)
            setBusy(false)
        }
    }
    const [edit, setEdit] = useState(false)
    const items = useMemo(() => orderQuestions(prompts, data), [prompts, data])
    if (!items || (data.status !== "SUBMITTED" && !edit)) {
        return (
            <AttemptReview
                tutor
                attempt={data}
                prompts={prompts}
                controls={
                    items &&
                    data.status === "CHECKED" && (
                        <div className="flex flex-wrap gap-2 xl:flex-col">
                            <Button
                                className="flex-1 xl:flex-auto"
                                variant="outline"
                                onClick={() => setEdit(true)}
                            >
                                <Pencil />
                                {t("review.edit")}
                            </Button>
                            <Button variant="outline" onClick={() => setReturning(true)}>
                                <RotateCcw />
                                {t("review.return")}
                            </Button>
                            <Dialog
                                open={returning}
                                onOpenChange={(v) => {
                                    if (!busy) setReturning(v)
                                }}
                            >
                                <DialogContent className="sm:max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>{t("review.sendBack")}</DialogTitle>
                                        <DialogDescription>{t("review.returnHint")}</DialogDescription>
                                    </DialogHeader>
                                    <ReviewText
                                        aria-label={t("review.general")}
                                        value={comment}
                                        update={setComment}
                                        disabled={busy}
                                    />
                                    {failed && (
                                        <p role="alert" className="text-sm text-destructive">
                                            {t("review.failed")}
                                        </p>
                                    )}
                                    <DialogFooter>
                                        <Button
                                            disabled={busy}
                                            variant="outline"
                                            onClick={() => setReturning(false)}
                                        >
                                            {t("practice.cancel")}
                                        </Button>
                                        <Button disabled={busy} onClick={sendBack}>
                                            {t("review.return")}
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )
                }
            />
        )
    }
    return <Editor {...props} items={items} cancel={() => setEdit(false)} />
}

function Editor({ path, data, reload, items, cancel }: Props & { items: Item[]; cancel: () => void }) {
    const { t } = useTranslation()
    const confirm = useConfirm()
    const session = useReview(path, data, items, reload)
    const { marks, missing, required, change, comment, setComment, state, busy, blocker, deferred } = session
    const submitted = data.status === "SUBMITTED"
    const entries = new Map(data.answers?.map((entry) => [entry.practice_item_id, entry]))
    const answers = useMemo(() => initialAnswers(data), [data])
    const score = required.reduce((sum, item) => sum + (marks[item.id].score ?? 0), 0)
    const message = session.localError
        ? t("review.localError")
        : !submitted
          ? t("review.unpublished")
          : state === "saved" && deferred.length
            ? t("review.needsScore")
            : state === "saved" && comment
              ? t("review.localGeneral")
              : t("attempt." + state)
    const [dialog, setDialog] = useState<"return" | "complete" | "update" | null>(null)
    function open(action: NonNullable<typeof dialog>) {
        const id = deferred[0]?.practice_item_id ?? (action === "complete" ? missing[0]?.id : undefined)
        if (id) {
            focusQuestion(id)
            return
        }
        setDialog(action)
    }
    async function discard() {
        if (
            !session.changed ||
            (await confirm({ title: t("review.discard"), confirmText: t("review.discardAction") }))
        )
            cancel()
    }
    const progress = { total: required.length, done: required.length - missing.length, scores: marks }
    return (
        <>
            <AttemptLayout
                items={items}
                answers={answers}
                grading={progress}
                solution="tutor"
                review={data}
                locked={busy}
                timer={<strong className="num text-sm">{t("practice.points", { count: score })}</strong>}
                controls={
                    <div className="space-y-2">
                        {submitted && (
                            <div
                                role="status"
                                className="flex items-center gap-1.5 text-xs text-muted-foreground"
                            >
                                {state === "saving" ? (
                                    <LoaderCircle className="size-4 shrink-0 animate-spin" />
                                ) : state === "saved" &&
                                  !deferred.length &&
                                  !session.localError &&
                                  !comment ? (
                                    <CloudCheck className="size-4 shrink-0" />
                                ) : null}
                                <span>{message}</span>
                                {state === "error" && (
                                    <Button size="xs" variant="outline" onClick={session.save}>
                                        {t("attempt.retry")}
                                    </Button>
                                )}
                            </div>
                        )}
                        {session.failed && (
                            <p role="alert" className="text-sm text-destructive">
                                {t("review.failed")}
                            </p>
                        )}
                        <div className="flex flex-wrap gap-2 xl:flex-col">
                            {submitted && missing.length ? (
                                <Button
                                    className="flex-1 xl:flex-auto"
                                    disabled={busy}
                                    onClick={() => focusQuestion(missing[0].id)}
                                >
                                    {t("review.next", {
                                        n: items.findIndex((i) => i.id === missing[0].id) + 1,
                                    })}
                                </Button>
                            ) : (
                                <Button
                                    className="flex-1 xl:flex-auto"
                                    disabled={busy || (!submitted && !session.changed)}
                                    onClick={() => open(submitted ? "complete" : "update")}
                                >
                                    <Check />
                                    {t(submitted ? "review.complete" : "review.publish")}
                                </Button>
                            )}
                            {submitted ? (
                                <Button
                                    variant="outline"
                                    className="max-sm:px-2"
                                    disabled={busy}
                                    onClick={() => open("return")}
                                >
                                    <RotateCcw />
                                    {t("review.return")}
                                </Button>
                            ) : (
                                <Button variant="outline" disabled={busy} onClick={discard}>
                                    {t("practice.cancel")}
                                </Button>
                            )}
                        </div>
                    </div>
                }
                renderExtra={(item) => {
                    const mark = marks[item.id]
                    const entry = entries.get(item.id)
                    const number = items.indexOf(item) + 1
                    return (
                        <>
                            {entry && mark && item.type !== "THEORY" && (
                                <>
                                    <Feedback
                                        entry={entry}
                                        audio={item.type === "AUDIO_ANSWER"}
                                        mark={mark}
                                        message={message}
                                        change={(objects, id, delay) =>
                                            change(
                                                item.id,
                                                {
                                                    media_reviews: [
                                                        ...mark.media_reviews.filter(
                                                            (m) => m.practice_attempt_answer_media_id !== id,
                                                        ),
                                                        {
                                                            practice_attempt_answer_media_id: id,
                                                            annotations: { objects },
                                                        },
                                                    ],
                                                },
                                                delay,
                                            )
                                        }
                                    />
                                    <div className="border-t pt-4">
                                        {item.grading_type !== "NONE" && (
                                            <div className="mb-2 -mt-1 flex items-center justify-between gap-2">
                                                <span className="text-sm font-medium">
                                                    {t("review.grade")}
                                                </span>
                                                <ScoreInput
                                                    number={number}
                                                    score={mark.score}
                                                    max={item.max_score}
                                                    disabled={busy}
                                                    onChange={(score) => change(item.id, { score }, true)}
                                                />
                                            </div>
                                        )}
                                        <ReviewText
                                            rows={2}
                                            placeholder={t("review.note")}
                                            aria-label={t("review.note") + " " + number}
                                            value={mark.review_comment}
                                            update={(text) => change(item.id, { review_comment: text }, true)}
                                        />
                                        {deferred.some((entry) => entry.practice_item_id === item.id) && (
                                            <p className="mt-3 text-xs text-muted-foreground">
                                                {t("review.localNote")}
                                            </p>
                                        )}
                                    </div>
                                </>
                            )}
                        </>
                    )
                }}
            >
                <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
                    <label htmlFor="review-general" className="font-semibold">
                        {t("review.general")}
                    </label>
                    <ReviewText
                        id="review-general"
                        className="mt-3"
                        rows={3}
                        value={comment}
                        update={setComment}
                        placeholder={t("review.generalHint")}
                    />
                    <p className="text-xs text-muted-foreground">
                        {t(submitted ? "review.generalLocal" : "review.unpublished")}
                    </p>
                </section>
            </AttemptLayout>
            <Dialog
                open={!!dialog}
                onOpenChange={(open) => {
                    if (!open) setDialog(null)
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {t(
                                dialog === "return"
                                    ? "review.sendBack"
                                    : dialog === "update"
                                      ? "review.publish"
                                      : "review.complete",
                            )}
                        </DialogTitle>
                        <DialogDescription>
                            {dialog === "return"
                                ? t("review.returnHint")
                                : t("review.confirmScore", { score })}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 font-medium">
                        {t("review.general")}
                        <ReviewText
                            className="mt-2 font-normal"
                            rows={4}
                            value={comment}
                            update={setComment}
                            placeholder={t("review.generalHint")}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialog(null)}>
                            {t("practice.cancel")}
                        </Button>
                        <Button
                            disabled={busy}
                            onClick={() => {
                                if (dialog) void session.finish(dialog)
                                setDialog(null)
                            }}
                        >
                            <Send />
                            {t(
                                dialog === "return"
                                    ? "review.return"
                                    : dialog === "update"
                                      ? "review.publish"
                                      : "review.complete",
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog
                open={blocker.state === "blocked"}
                onOpenChange={(open) => {
                    if (!open) blocker.reset?.()
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("review.discard")}</DialogTitle>
                        <DialogDescription>{t("review.leaveHint")}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => blocker.reset?.()}>
                            {t("practice.cancel")}
                        </Button>
                        <Button disabled={busy} onClick={() => blocker.proceed?.()}>
                            {t("review.leave")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}

function ScoreInput({
    number,
    score,
    max,
    disabled,
    onChange,
}: {
    number: number
    score: number | null
    max: number | null
    disabled: boolean
    onChange: (score: number) => void
}) {
    const { t } = useTranslation()
    const input = useRef<HTMLInputElement>(null)
    const [open, setOpen] = useState(false)
    const [empty, setEmpty] = useState(false)
    const label = t("review.gradeLabel", { n: number })
    // Opening the picker must not mark an ungraded answer as reviewed.
    const value = empty ? null : (score ?? 0)
    const caption =
        score == null
            ? t("review.setScore")
            : max == null
              ? t("practice.points", { count: score })
              : t("review.scoreOf", { score, max })

    function set(value: number, close = false) {
        if (!Number.isSafeInteger(value) || value < 0 || (max != null && value > max)) return
        setEmpty(false)
        if (value !== score) onChange(value)
        if (close) setOpen(false)
    }

    return (
        <Popover
            open={open && !disabled}
            onOpenChange={(v) => {
                setOpen(v)
                setEmpty(false)
            }}
        >
            <PopoverTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="num text-primary hover:bg-accent aria-expanded:bg-accent"
                    disabled={disabled}
                    aria-label={label + ", " + caption}
                >
                    {caption}
                    <ChevronDown className="size-3.5" />
                </Button>
            </PopoverTrigger>
            <PopoverContent
                align="end"
                sideOffset={6}
                collisionPadding={12}
                aria-label={label}
                className="w-56 gap-3 p-3.5"
                onOpenAutoFocus={(e) => {
                    e.preventDefault()
                    if (!window.matchMedia("(pointer: coarse)").matches) input.current?.focus()
                }}
            >
                <div className="font-medium">{t("review.grade")}</div>
                <div className="flex items-center justify-between rounded-[10px] border border-input p-0.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/15">
                    <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("review.less")}
                        disabled={score == null || score === 0}
                        onClick={() => set((score ?? 0) - 1)}
                    >
                        <Minus />
                    </Button>
                    <label className="num flex min-w-0 flex-1 cursor-text items-baseline justify-center gap-1.5 text-muted-foreground">
                        <input
                            ref={input}
                            type="text"
                            role="spinbutton"
                            aria-label={label}
                            aria-valuemin={0}
                            aria-valuemax={max ?? undefined}
                            aria-valuenow={value ?? undefined}
                            inputMode="numeric"
                            autoComplete="off"
                            className="min-w-[2ch] bg-transparent text-center text-base font-semibold text-foreground outline-none"
                            style={{ width: String(value ?? "").length + "ch" }}
                            value={value ?? ""}
                            onFocus={(e) => e.currentTarget.select()}
                            onBlur={() => setEmpty(false)}
                            onChange={(e) => {
                                const text = e.target.value
                                if (!text) setEmpty(true)
                                else if (/^\d+$/.test(text)) set(Number(text))
                            }}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.preventDefault()
                                    if (value != null) set(value)
                                    setOpen(false)
                                }
                                if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return
                                e.preventDefault()
                                set((value ?? 0) + (e.key === "ArrowUp" ? 1 : -1))
                            }}
                        />
                        {max != null && <span>/ {max}</span>}
                    </label>
                    <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t("review.more")}
                        disabled={(score ?? 0) >= (max ?? Number.MAX_SAFE_INTEGER)}
                        onClick={() => set((score ?? 0) + 1)}
                    >
                        <Plus />
                    </Button>
                </div>
                <div className="flex gap-2">
                    <Button
                        className="flex-1"
                        variant="outline"
                        type="button"
                        size="sm"
                        onClick={() => set(0, true)}
                    >
                        {t("practice.points", { count: 0 })}
                    </Button>
                    {max != null && max > 0 && (
                        <Button type="button" size="sm" className="flex-1" onClick={() => set(max, true)}>
                            {t("review.fullScore")}
                        </Button>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    )
}
