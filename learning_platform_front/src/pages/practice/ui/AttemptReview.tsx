import { useTranslation } from "react-i18next"
import { CheckCircle2, Info, MessageSquareText, Paperclip } from "lucide-react"
import type { Answer, Attempt, Item } from "@/entities/practice/api"
import { orderQuestions } from "@/entities/practice/attemptQuestions"
import { initialAnswers } from "@/entities/practice/useAnswers"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { EmptyState } from "@/shared/ui/States"
import { AttemptLayout } from "./AttemptLayout"

type Props = {
    attempt: Attempt
    prompts?: Item[] | null
    tutor?: boolean
}

export function AttemptReview({ attempt: data, prompts, tutor }: Props) {
    const items = orderQuestions(prompts, data)
    const entries = new Map(data.answers?.map((row) => [row.practice_item_id, row]))
    return (
        <>
            {data.comment && <ReviewComment text={data.comment} />}
            {items ? (
                <AttemptLayout
                    items={items}
                    answers={initialAnswers(data)}
                    review={data}
                    renderExtra={(item) => (
                        <Feedback entry={entries.get(item.id)} audio={item.type === "AUDIO_ANSWER"} />
                    )}
                />
            ) : (
                <SavedAnswers attempt={data} tutor={tutor} />
            )}
        </>
    )
}

type Entry = NonNullable<Attempt["answers"]>[number]

function ReviewComment({ text }: { text: string }) {
    const { t } = useTranslation()
    return (
        <div className="space-y-1.5 rounded-lg bg-surface-2 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium">
                <MessageSquareText className="size-4 text-muted-foreground" />
                {t("attempt.teacherComment")}
            </p>
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p>
        </div>
    )
}

function Feedback({ entry, audio }: { entry?: Entry; audio?: boolean }) {
    const { t } = useTranslation()
    if (!entry) return null
    return (
        <>
            {entry.practice_attempt_answer_medias?.map((file, i) => {
                const url = getMediaObjectUrl(file.media_object_id) ?? undefined
                const name = entry.answer?.filenames?.[i] || t("practice.file") + " " + (i + 1)
                return (
                    <div key={file.media_object_id} className="space-y-2 text-sm [overflow-wrap:anywhere]">
                        {audio && url && (
                            <audio
                                controls
                                preload="metadata"
                                src={url}
                                aria-label={name}
                                className="max-w-full"
                            />
                        )}
                        <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-accent-foreground hover:underline"
                        >
                            <Paperclip className="size-4 shrink-0" />
                            {name}
                        </a>
                    </div>
                )
            })}
            {entry.review_comment && <ReviewComment text={entry.review_comment} />}
        </>
    )
}

function SavedAnswers({ attempt, tutor }: Pick<Props, "attempt" | "tutor">) {
    const { t } = useTranslation()
    const positions = new Map(attempt.questions_order?.map((id, i) => [id, i + 1]))
    const rows = [...(attempt.answers ?? [])].sort(
        (a, b) =>
            (positions.get(a.practice_item_id) ?? Infinity) - (positions.get(b.practice_item_id) ?? Infinity),
    )
    if (!rows.length) return <EmptyState compact title={t("attempt.noAnswers")} />
    return (
        <section className="space-y-4">
            <h2 className="font-semibold">{t(tutor ? "tutorAttempts.answers" : "attempt.yourAnswers")}</h2>
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Info className="mt-0.5 size-4 shrink-0" />
                {t(tutor ? "tutorAttempts.noPrompts" : "attempt.onlyAnswers")}
            </p>
            <ol className="space-y-4">
                {rows.map((entry, i) => (
                    <li
                        key={entry.practice_item_id}
                        className="space-y-3 rounded-xl border p-4 text-sm [overflow-wrap:anywhere] sm:p-5"
                    >
                        <div className="flex justify-between gap-2 font-medium">
                            <span>
                                {positions.has(entry.practice_item_id)
                                    ? t("attempt.task", { n: positions.get(entry.practice_item_id) })
                                    : t("attempt.answerNumber", { n: i + 1 })}
                            </span>
                            {entry.score != null && (
                                <span>{t("practice.points", { count: entry.score })}</span>
                            )}
                        </div>
                        {entry.answer && (
                            <div className="whitespace-pre-wrap">
                                <AnswerText answer={entry.answer} />
                            </div>
                        )}
                        <Feedback entry={entry} />
                    </li>
                ))}
            </ol>
        </section>
    )
}

function AnswerText({ answer }: { answer: Answer }) {
    const { t } = useTranslation()
    const filled = "rounded-lg border border-primary/30 bg-accent px-3 py-2 text-accent-foreground"
    if (answer.pairs?.length)
        return (
            <ul className="space-y-2">
                {answer.pairs.map(([a, b], i) => (
                    <li key={i} className="grid grid-cols-2 gap-2">
                        <span className="rounded-lg bg-muted px-3 py-2">{a}</span>
                        <span className={filled}>{b || "…"}</span>
                    </li>
                ))}
            </ul>
        )
    const parts = answer.gaps ?? answer.order ?? answer.labels
    if (parts?.length)
        return (
            <ol className="space-y-2">
                {parts.map((x, i) => (
                    <li key={i} className={filled + " flex items-center gap-2"}>
                        {answer.labels ? <CheckCircle2 className="size-4 shrink-0" /> : <span>{i + 1}.</span>}
                        <span>{x || "…"}</span>
                    </li>
                ))}
            </ol>
        )
    if (String(answer.value ?? "").trim()) return <div className={filled}>{String(answer.value)}</div>
    return answer.filenames?.length ? null : (
        <span className="text-muted-foreground">{t("attempt.skipped")}</span>
    )
}
