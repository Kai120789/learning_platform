import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Check, CloudCheck, LoaderCircle, Pencil, RotateCcw, Send } from "lucide-react"
import { practiceApi, type Attempt, type Item } from "@/entities/practice/api"
import { orderQuestions } from "@/entities/practice/attemptQuestions"
import { initialAnswers } from "@/entities/practice/useAnswers"
import { focusQuestion } from "@/entities/practice/questions"
import { useReview } from "@/entities/practice/useReview"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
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
import { AttemptReview, AnswerKey, Feedback } from "./AttemptReview"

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
                    const numeric = item.grading_type !== "NONE"
                    const number = items.indexOf(item) + 1
                    return (
                        <>
                            <AnswerKey item={item} showOrder />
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
                                    <div className="space-y-3 border-t pt-4">
                                        {numeric && (
                                            <div className="flex flex-wrap items-center gap-2 text-sm">
                                                <label
                                                    className="mr-1 font-medium"
                                                    htmlFor={"grade-" + item.id}
                                                >
                                                    {t("review.grade")}
                                                </label>
                                                {item.max_score != null && item.max_score <= 6 ? (
                                                    Array.from({ length: item.max_score + 1 }, (_, i) => (
                                                        <Button
                                                            key={i}
                                                            size="icon-sm"
                                                            className="num"
                                                            variant={mark.score === i ? "default" : "outline"}
                                                            disabled={busy}
                                                            aria-label={t("review.gradeLabel", {
                                                                n: number,
                                                                score: i,
                                                            })}
                                                            aria-pressed={mark.score === i}
                                                            onClick={() => change(item.id, { score: i })}
                                                        >
                                                            {i}
                                                        </Button>
                                                    ))
                                                ) : (
                                                    <ScoreInput
                                                        id={item.id}
                                                        score={mark.score}
                                                        max={item.max_score}
                                                        onChange={(score) => change(item.id, { score })}
                                                    />
                                                )}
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
                                            <p className="text-xs text-muted-foreground">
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
    id,
    score,
    max,
    onChange,
}: {
    id: number
    score: number | null
    max: number | null
    onChange: (score: number) => void
}) {
    const { t } = useTranslation()
    const [value, setValue] = useState(score == null ? "" : String(score))
    return (
        <div className="flex items-center gap-2">
            <Input
                id={"grade-" + id}
                className="w-20"
                inputMode="numeric"
                placeholder="–"
                value={value}
                onChange={(e) => {
                    const text = e.target.value
                    if (
                        !/^\d*$/.test(text) ||
                        !Number.isSafeInteger(Number(text)) ||
                        (max != null && Number(text) > max)
                    )
                        return
                    setValue(text)
                    if (text) onChange(Number(text))
                }}
                onBlur={() => {
                    if (!value && score != null) setValue(String(score))
                }}
            />
            {max != null && <span className="text-muted-foreground">{t("review.max", { max })}</span>}
        </div>
    )
}
