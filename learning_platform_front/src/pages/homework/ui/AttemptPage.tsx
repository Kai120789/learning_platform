import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import {
    ArrowLeft,
    BookOpen,
    Check,
    CheckCheck,
    CloudAlert,
    CloudCheck,
    LoaderCircle,
    Paperclip,
    Send,
    Timer,
} from "lucide-react"
import { detailLink, mediaIDs, practiceApi, type Draft, type Item, type Session } from "@/entities/practice/api"
import { useAnswers } from "@/entities/practice/useAnswers"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/PageHeader"
import { useConfirm } from "@/shared/ui/confirmContext"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { QuestionView } from "./QuestionView"
import { QuestionIcon } from "./QuestionType"
import { AnswerFiles } from "./AnswerFiles"

function complete(item: Item, draft?: Draft) {
    if (!draft) return false
    const a = draft.answer
    if (a.gaps) return a.gaps.length > 0 && a.gaps.every((v) => v.trim())
    if (a.pairs) return a.pairs.length > 0 && a.pairs.every((row) => row[1])
    if (item.type === "NUMBER_INPUT")
        return !!String(a.value ?? "").trim() && Number.isFinite(Number(String(a.value).replace(",", ".")))
    return Boolean(
        a.selected?.length || a.order?.length || String(a.value ?? "").trim() || draft.media_object_ids.length,
    )
}

function Clock({ end, onFinish }: { end: string; onFinish: () => void }) {
    const [now, setNow] = useState(() => Date.now())
    const seconds = Math.max(0, Math.ceil((Date.parse(end) - now) / 1000))
    useEffect(() => {
        const interval = window.setInterval(() => setNow(Date.now()), 500)
        return () => window.clearInterval(interval)
    }, [])
    useEffect(() => {
        if (!seconds) onFinish()
    }, [seconds, onFinish])
    const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
    if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600))
    return (
        <span
            role="timer"
            className={cn(
                "inline-flex items-center gap-1.5 font-semibold tabular-nums",
                seconds <= 120 && "text-destructive",
            )}
        >
            <Timer className="size-4" />
            {parts.map((v) => String(v).padStart(2, "0")).join(":")}
        </span>
    )
}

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
        const el = document.getElementById("task-" + id)
        el?.scrollIntoView({ block: "start", behavior: "instant" })
        el?.focus({ preventScroll: true })
        pinned.current = window.scrollY
        setActive(id)
    }
    return { active, jump }
}

export function AttemptPage({ session }: { session: Session }) {
    const { t } = useTranslation()
    const { practice, attempt } = session
    const navigate = useNavigate()
    const confirm = useConfirm()
    const [expired, setExpired] = useState(false)
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const items = practice.practice_items ?? []
    const { active, jump } = useActiveQuestion(items)
    const { answers, update, attach, remove, flush, save, state, uploads, setUploads, blocker } = useAnswers(
        session,
        expired,
    )
    const questions = items.filter((item) => item.type !== "THEORY")
    const done = questions.filter((item) => complete(item, answers[item.id])).length
    const unsolved = questions.length - done
    const locked = busy || expired
    const progress = questions.length ? done / questions.length : 1
    const invalid = questions.find(
        (item) =>
            item.type === "NUMBER_INPUT" &&
            String(answers[item.id]?.answer.value ?? "").trim() &&
            !complete(item, answers[item.id]),
    )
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
    const back = detailLink(false, practice.id)
    async function submit() {
        if (locked || uploads) return
        if (invalid) {
            jump(invalid.id)
            return
        }
        if (
            !(await confirm({
                title: t("attempt.submitTitle"),
                description: unsolved ? t("attempt.incomplete", { n: unsolved }) : t("attempt.submitHint"),
                confirmText: t("attempt.send"),
            }))
        )
            return
        setBusy(true)
        setFailed(false)
        try {
            const revision = await flush()
            const result = await practiceApi.submit(practice.id, attempt.id, revision)
            navigate(back + "?attempt=" + result.id, { replace: true })
        } catch {
            setFailed(true)
        } finally {
            setBusy(false)
        }
    }
    const SaveIcon = state === "error" ? CloudAlert : state === "saving" || uploads ? LoaderCircle : CloudCheck
    return (
        <>
            <PageHeader
                title={practice.title}
                breadcrumbs={[
                    { label: t("interface.navigation.assignments"), to: "/homework" },
                    { label: practice.title, to: back },
                    { label: t("attempt.number", { n: attempt.attempt_number }) },
                ]}
            />
            <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_268px] xl:gap-6">
                <aside className="sticky top-16 z-10 min-w-0 space-y-3 rounded-xl border bg-card p-3 shadow-soft lg:top-0 xl:col-start-2 xl:row-start-1 xl:top-5 xl:space-y-4 xl:p-5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="font-medium tabular-nums">
                            {questions.length
                                ? t("attempt.progress", { done, total: questions.length })
                                : t("practice.THEORY")}
                        </span>
                        {attempt.expires_at && (
                            <Clock end={attempt.expires_at} onFinish={() => setExpired(true)} />
                        )}
                    </div>
                    <div className="hidden h-1.5 overflow-hidden rounded-full bg-muted xl:block">
                        <div
                            className="h-full rounded-full bg-primary transition-[width]"
                            style={{ width: progress * 100 + "%" }}
                        />
                    </div>
                    <div
                        ref={rail}
                        role="navigation"
                        aria-label={t("practice.outline")}
                        className="relative flex gap-1.5 overflow-auto p-0.5 xl:grid xl:max-h-[34dvh] xl:grid-cols-5 xl:gap-2"
                    >
                        {items.map((item, index) => {
                            const answered = complete(item, answers[item.id])
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    aria-current={active === item.id ? "step" : undefined}
                                    aria-label={
                                        t("attempt.task", { n: index + 1 }) + " · " + t("practice." + item.type)
                                    }
                                    title={String(item.content.text ?? "")}
                                    onClick={() => jump(item.id)}
                                    className={cn(
                                        "relative grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border text-[13px] font-medium tabular-nums outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring xl:h-9 xl:w-full",
                                        answered
                                            ? "border-transparent bg-accent text-accent-foreground"
                                            : "text-muted-foreground",
                                        active === item.id && "border-primary bg-primary text-primary-foreground",
                                    )}
                                >
                                    {item.type === "THEORY" ? <BookOpen className="size-4" /> : index + 1}
                                    {answered && (
                                        <Check className="absolute right-0.5 top-0.5 size-2.5" strokeWidth={3} />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                    <div className="flex items-center justify-between gap-2 xl:flex-col-reverse xl:items-stretch xl:border-t xl:pt-4">
                        <div
                            role="status"
                            className={cn(
                                "flex items-center gap-1.5 text-xs text-muted-foreground xl:justify-center",
                                state === "error" && "text-destructive",
                            )}
                        >
                            <SaveIcon
                                className={cn("size-4 shrink-0", SaveIcon === LoaderCircle && "animate-spin")}
                            />
                            {t(uploads ? "attempt.uploading" : "attempt." + state)}
                        </div>
                        <Button disabled={locked || !!uploads} onClick={submit}>
                            <Send />
                            {t("attempt.send")}
                        </Button>
                    </div>
                    {(state === "error" || failed) && (
                        <div role="alert" className="space-y-2 text-sm">
                            <p className="text-destructive">{t("attempt.failed")}</p>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                    if (failed && state !== "error") void submit()
                                    else {
                                        setFailed(false)
                                        save()
                                    }
                                }}
                            >
                                {t("attempt.retry")}
                            </Button>
                            <Button size="sm" variant="link" onClick={() => navigate(back)}>
                                {t("attempt.overview")}
                            </Button>
                        </div>
                    )}
                </aside>
                <fieldset disabled={locked} className="min-w-0 space-y-4 xl:col-start-1 xl:row-start-1">
                    {items.map((item, index) => {
                        const draft = answers[item.id]
                        const theory = item.type === "THEORY"
                        return (
                            <section
                                tabIndex={-1}
                                aria-label={t("attempt.task", { n: index + 1 })}
                                key={item.id}
                                id={"task-" + item.id}
                                className={cn(
                                    "scroll-mt-[13.5rem] space-y-4 rounded-xl border p-4 outline-none sm:p-5 lg:scroll-mt-40 xl:scroll-mt-6",
                                    theory && "bg-surface-2",
                                )}
                            >
                                <header className="flex items-center gap-2 text-sm">
                                    <span className="mr-1 grid size-7 shrink-0 place-items-center rounded-lg bg-accent font-semibold text-accent-foreground">
                                        {index + 1}
                                    </span>
                                    <QuestionIcon kind={item.type} className="text-muted-foreground" />
                                    <h2 className="font-medium">{t("practice." + item.type)}</h2>
                                    {item.max_score != null && (
                                        <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">
                                            {t("practice.points", { count: item.max_score })}
                                        </span>
                                    )}
                                </header>
                                <QuestionView
                                    kind={item.type}
                                    content={item.content}
                                    preview
                                    answer={draft?.answer}
                                    onAnswer={(answer) => update(item.id, answer)}
                                />
                                {item === invalid && (
                                    <p role="alert" className="text-sm text-destructive">
                                        {t("attempt.invalid")}
                                    </p>
                                )}
                                {mediaIDs(item).map((id, i) => (
                                    <a
                                        className="inline-flex items-center gap-1.5 pr-3 text-sm text-accent-foreground hover:underline"
                                        key={id}
                                        href={getMediaObjectUrl(id) ?? undefined}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Paperclip className="size-4" />
                                        {t("practice.file")} {i + 1}
                                    </a>
                                ))}
                                {!expired && (item.type === "OPEN_ANSWER" || item.type === "AUDIO_ANSWER") && (
                                    <AnswerFiles
                                        audio={item.type === "AUDIO_ANSWER"}
                                        draft={draft}
                                        attach={(ids, names) => attach(item.id, ids, names)}
                                        remove={(i) => remove(item.id, i)}
                                        pending={(delta) => setUploads((n) => n + delta)}
                                    />
                                )}
                            </section>
                        )
                    })}
                    <div className="flex flex-wrap justify-between gap-3">
                        <Button variant="outline" onClick={() => navigate(back)}>
                            <ArrowLeft />
                            {t("attempt.overview")}
                        </Button>
                        <Button disabled={!!uploads} onClick={submit}>
                            <CheckCheck />
                            {t("attempt.send")}
                        </Button>
                    </div>
                </fieldset>
            </div>
            <Dialog
                open={expired || blocker.state === "blocked"}
                onOpenChange={(v) => {
                    if (!v && !expired) blocker.reset?.()
                }}
            >
                <DialogContent showCloseButton={!expired} className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t(expired ? "attempt.expired" : "attempt.leave")}</DialogTitle>
                        <DialogDescription>
                            {t(expired ? "attempt.expiredHint" : "attempt.leaveHint")}
                        </DialogDescription>
                    </DialogHeader>
                    {expired ? (
                        <Button onClick={() => navigate(back, { replace: true })}>{t("attempt.history")}</Button>
                    ) : (
                        <div className="flex flex-wrap justify-end gap-2">
                            <Button variant="outline" onClick={() => blocker.reset?.()}>
                                {t("practice.cancel")}
                            </Button>
                            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
                                {t("attempt.exit")}
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    )
}
