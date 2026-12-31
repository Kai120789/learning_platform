import { promptSummary } from "./math"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Check } from "lucide-react"
import { mediaIDs, type Answer, type Attempt, type Draft, type Item } from "@/entities/practice/api"
import { complete, focusQuestion, hasAnswer } from "@/entities/practice/questions"
import { PromptFile } from "./Attachments"
import { cn } from "@/shared/lib/utils"
import { QuestionView } from "./QuestionView"
import { QuestionIcon } from "./QuestionType"

function useActiveQuestion(items: Item[]) {
    const [active, setActive] = useState(items[0]?.id)
    const pinned = useRef<number | null>(null)
    useEffect(() => {
        const elements = items.map((it) => document.getElementById("task-" + it.id)!)
        if (!elements.length) return
        let frame = 0
        function update() {
            frame = 0
            const top = parseFloat(getComputedStyle(elements[0]).scrollMarginTop)
            const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
            const index = elements.findLastIndex(
                (el) => el.getBoundingClientRect().top <= top + (innerHeight - top) * 0.28,
            )
            setActive(items[atEnd ? items.length - 1 : Math.max(index, 0)].id)
        }
        function schedule() {
            if (pinned.current !== null && Math.abs(window.scrollY - pinned.current) < 3) return
            pinned.current = null
            if (!frame) frame = requestAnimationFrame(update)
        }
        window.addEventListener("scroll", schedule, { passive: true })
        window.addEventListener("resize", schedule)
        return () => {
            window.removeEventListener("scroll", schedule)
            window.removeEventListener("resize", schedule)
            cancelAnimationFrame(frame)
        }
    }, [items])
    function jump(id: number) {
        focusQuestion(id)
        pinned.current = window.scrollY
        setActive(id)
    }
    return { active, jump }
}

type Props = {
    items: Item[]
    answers: Record<number, Draft>
    timer?: ReactNode
    controls?: ReactNode
    locked?: boolean
    onAnswer?: (id: number, answer: Answer) => void
    renderExtra: (item: Item) => ReactNode
    children?: ReactNode
    attemptId?: number
    review?: Attempt
    solution?: "student" | "tutor"
    grading?: { done: number; total: number; scores: Record<number, { score: number | null }> }
}

export function AttemptLayout({
    items,
    answers,
    timer,
    controls,
    locked,
    onAnswer,
    renderExtra,
    children,
    attemptId,
    review,
    solution,
    grading,
}: Props) {
    const { t } = useTranslation()
    const { active, jump } = useActiveQuestion(items)
    const questions = items.filter((item) => item.type !== "THEORY")
    const total = grading?.total ?? questions.length
    const scores = new Map(review?.answers?.map((row) => [row.practice_item_id, row.score]))
    const done = grading?.done ?? questions.filter((item) => complete(item, answers[item.id])).length
    const rail = useRef<HTMLDivElement>(null)
    useEffect(() => {
        window.scrollTo(0, 0)
    }, [])
    useEffect(() => {
        const list = rail.current
        const current = list?.querySelector<HTMLElement>('[aria-current="step"]')
        if (!list || !current) return
        if (list.scrollWidth > list.clientWidth)
            list.scrollLeft = current.offsetLeft - list.clientWidth / 2 + current.offsetWidth / 2
        if (list.scrollHeight > list.clientHeight) list.scrollTop = current.offsetTop - list.clientHeight / 2
    }, [active])

    return (
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_268px] xl:gap-6">
            <aside className="sticky top-16 z-10 min-w-0 space-y-3 rounded-xl border bg-card p-3 shadow-soft lg:top-0 xl:col-start-2 xl:row-start-1 xl:top-5 xl:space-y-4 xl:p-5">
                <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium tabular-nums">
                        {total
                            ? t(
                                  grading
                                      ? "review.progress"
                                      : review
                                        ? "attempt.answerCount"
                                        : "attempt.progress",
                                  { done, total },
                              )
                            : t(grading ? "review.noScores" : "practice.THEORY")}
                    </span>
                    {timer}
                </div>
                <div className="hidden h-1.5 overflow-hidden rounded-full bg-muted xl:block">
                    <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{ width: (total ? done / total : 1) * 100 + "%" }}
                    />
                </div>
                <div
                    ref={rail}
                    role="navigation"
                    aria-label={t("practice.outline")}
                    className="relative flex gap-1.5 overflow-auto p-0.5 xl:grid xl:max-h-[34dvh] xl:grid-cols-5 xl:gap-2"
                >
                    {items.map((item, index) => {
                        const theory = item.type === "THEORY"
                        const answered =
                            !theory &&
                            (grading
                                ? grading.scores[item.id]?.score != null
                                : complete(item, answers[item.id]))
                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-current={active === item.id ? "step" : undefined}
                                aria-label={
                                    theory
                                        ? index + 1 + ". " + t("practice.THEORY")
                                        : t("attempt.task", { n: index + 1 }) +
                                          " · " +
                                          t("practice." + item.type)
                                }
                                title={promptSummary(item.content.text, t("exercise.formula"))}
                                onClick={() => jump(item.id)}
                                className={cn(
                                    "relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border text-[13px] font-medium tabular-nums outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring xl:h-9 xl:w-full",
                                    answered
                                        ? "border-transparent bg-accent text-accent-foreground"
                                        : "text-muted-foreground",
                                    theory &&
                                        "border-dashed border-primary/60 bg-surface-2 text-accent-foreground",
                                    active === item.id && "border-primary bg-primary text-primary-foreground",
                                    theory &&
                                        active === item.id &&
                                        "after:absolute after:inset-0.5 after:rounded-[5px] after:border after:border-dashed after:border-primary-foreground/80",
                                )}
                            >
                                {index + 1}
                                {answered && (
                                    <Check className="absolute right-0.5 top-0.5 size-2.5" strokeWidth={3} />
                                )}
                            </button>
                        )
                    })}
                </div>

                {controls}
            </aside>
            <fieldset disabled={locked} className="min-w-0 space-y-4 xl:col-start-1 xl:row-start-1">
                {items.map((item, index) => {
                    const draft = answers[item.id]
                    const n = index + 1
                    const theory = item.type === "THEORY"
                    const score = scores.get(item.id)
                    const skipped = !theory && review && !hasAnswer(draft)
                    const points =
                        score != null && item.max_score != null
                            ? t("attempt.scored", { score, max: item.max_score })
                            : score != null
                              ? t("practice.points", { count: score })
                              : item.max_score != null
                                ? t("practice.points", { count: item.max_score })
                                : null
                    return (
                        <section
                            tabIndex={-1}
                            aria-label={theory ? n + ". " + t("practice.THEORY") : t("attempt.task", { n })}
                            key={item.id}
                            id={"task-" + item.id}
                            className={cn(
                                grading && "max-xl:scroll-mt-[17rem]",
                                "min-w-0 scroll-mt-[13.5rem] space-y-4 rounded-xl border p-4 outline-none sm:p-5 lg:scroll-mt-40 xl:scroll-mt-6",
                                theory && "bg-surface-2",
                            )}
                        >
                            <header className="grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-1 text-sm sm:grid-cols-[auto_auto_minmax(0,1fr)_auto]">
                                <span className="mr-1 grid size-7 place-items-center rounded-lg bg-accent font-semibold text-accent-foreground">
                                    {n}
                                </span>
                                <QuestionIcon kind={item.type} className="text-muted-foreground" />
                                <h2 className="min-w-0 font-medium [overflow-wrap:anywhere]">
                                    {t("practice." + item.type)}
                                </h2>
                                {!grading && !theory && points && (
                                    <span className="col-start-3 text-[13px] text-muted-foreground sm:col-start-4">
                                        {review && score == null
                                            ? t("attempt.maxPoints", { points })
                                            : points}
                                    </span>
                                )}
                            </header>
                            <QuestionView
                                seed={(attemptId ?? review?.id ?? 0) * 7919 + item.id}
                                kind={item.type}
                                content={item.content}
                                preview={!review}
                                readOnly={!!review}
                                solution={solution}
                                answer={draft?.answer}
                                onAnswer={onAnswer && ((answer) => onAnswer(item.id, answer))}
                            />
                            {skipped && (
                                <p className="text-sm text-muted-foreground">{t("attempt.skipped")}</p>
                            )}
                            {mediaIDs(item).map((id, i) => (
                                <PromptFile key={id} id={id} index={i} />
                            ))}
                            {renderExtra(item)}
                        </section>
                    )
                })}
                {children}
            </fieldset>
        </div>
    )
}
