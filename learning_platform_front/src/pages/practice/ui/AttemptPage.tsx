import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, CheckCheck, CloudAlert, CloudCheck, LoaderCircle, Send, Timer } from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { practiceApi, type Session } from "@/entities/practice/api"
import { useAnswers } from "@/entities/practice/useAnswers"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/PageHeader"
import { useConfirm } from "@/shared/ui/confirmContext"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { rememberQuestions } from "@/entities/practice/attemptQuestions"
import { complete, focusQuestion } from "@/entities/practice/questions"
import { AttemptLayout } from "./AttemptLayout"
import { AnswerFiles } from "./AnswerFiles"

function Clock({ end, onFinish }: { end: string; onFinish: () => void }) {
    const { t } = useTranslation()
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
                seconds <= 300 && "text-destructive",
            )}
        >
            {seconds > 0 && seconds <= 300 && (
                <span className="hidden text-xs xl:inline" role="status">
                    {t("exercise.five")}
                </span>
            )}
            <Timer className="size-4" />
            {parts.map((v) => String(v).padStart(2, "0")).join(":")}
        </span>
    )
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
    const userId = useAppSelector(getUserFullData)?.user.userID
    useEffect(() => {
        if (userId) rememberQuestions(userId, session)
    }, [userId, session])
    const {
        conflict,
        resolve,
        savedAt,
        storageFailed,
        answers,
        update,
        attach,
        remove,
        flush,
        save,
        state,
        uploads,
        setUploads,
        blocker,
    } = useAnswers(session, expired, userId)
    const questions = items.filter((item) => item.type !== "THEORY")
    const done = questions.filter((item) => complete(item, answers[item.id])).length
    const unsolved = questions.length - done
    const locked = busy || expired || conflict
    const invalid = questions.find(
        (item) =>
            item.type === "NUMBER_INPUT" &&
            String(answers[item.id]?.answer.value ?? "").trim() &&
            !complete(item, answers[item.id]),
    )
    const back = getRoutePracticeDetail(practice.id)
    async function submit() {
        if (locked || uploads) return
        if (invalid) {
            focusQuestion(invalid.id)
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
    const SaveIcon =
        conflict || state === "error" ? CloudAlert : state === "saving" || uploads ? LoaderCircle : CloudCheck
    return (
        <>
            <PageHeader
                title={practice.title}
                breadcrumbs={[
                    { label: t("practice.practices"), to: getRoutePractice() },
                    { label: practice.title, to: back },
                    { label: t("attempt.number", { n: attempt.attempt_number }) },
                ]}
            />
            <AttemptLayout
                attemptId={attempt.id}
                items={items}
                answers={answers}
                locked={locked}
                onAnswer={update}
                timer={
                    attempt.expires_at && <Clock end={attempt.expires_at} onFinish={() => setExpired(true)} />
                }
                controls={
                    <>
                        <div className="flex items-center justify-between gap-2 xl:flex-col-reverse xl:items-stretch xl:border-t xl:pt-4">
                            <div
                                role="status"
                                className={cn(
                                    "flex items-center gap-1.5 text-xs text-muted-foreground xl:justify-center",
                                    state === "error" && "text-destructive",
                                )}
                            >
                                <SaveIcon
                                    className={cn(
                                        "size-4 shrink-0",
                                        SaveIcon === LoaderCircle && "animate-spin",
                                    )}
                                />
                                {t(
                                    conflict
                                        ? "exercise.conflict"
                                        : uploads
                                          ? "attempt.uploading"
                                          : "attempt." + state,
                                )}
                                {savedAt && !uploads && state === "saved" && (
                                    <time className="tabular-nums">
                                        {savedAt.toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </time>
                                )}
                            </div>
                            <Button disabled={locked || !!uploads} onClick={submit}>
                                <Send />
                                {t("attempt.send")}
                            </Button>
                        </div>
                        {conflict && (
                            <div role="alert" className="space-y-2 text-sm">
                                <p>{t("exercise.newRevision")}</p>
                                <div className="flex flex-wrap gap-2">
                                    <Button size="sm" onClick={() => resolve(false)}>
                                        {t("exercise.server")}
                                    </Button>
                                    <Button size="sm" variant="outline" onClick={() => resolve(true)}>
                                        {t("exercise.mine")}
                                    </Button>
                                </div>
                            </div>
                        )}
                        {storageFailed && state !== "saved" && (
                            <p role="alert" className="text-sm text-destructive">
                                {t("exercise.noStorage")}
                            </p>
                        )}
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
                    </>
                }
                renderExtra={(item) => (
                    <>
                        {item === invalid && (
                            <p role="alert" className="text-sm text-destructive">
                                {t("attempt.invalid")}
                            </p>
                        )}
                        {!expired && (item.type === "OPEN_ANSWER" || item.type === "AUDIO_ANSWER") && (
                            <AnswerFiles
                                audio={item.type === "AUDIO_ANSWER"}
                                draft={answers[item.id]}
                                attach={(ids, names) => attach(item.id, ids, names)}
                                remove={(i) => remove(item.id, i)}
                                pending={(delta) => setUploads((n) => n + delta)}
                            />
                        )}
                    </>
                )}
            >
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
            </AttemptLayout>
            <Dialog
                open={expired || blocker.state === "blocked"}
                onOpenChange={(v) => {
                    if (!v && !expired) blocker.reset?.()
                }}
            >
                <DialogContent showCloseButton={!expired} className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t(expired ? "attempt.expired" : "attempt.leave")}</DialogTitle>
                    </DialogHeader>
                    <DialogDescription>
                        {t(expired ? "attempt.expiredHint" : "attempt.leaveHint")}
                    </DialogDescription>
                    {expired ? (
                        <Button onClick={() => navigate(back, { replace: true })}>
                            {t("attempt.history")}
                        </Button>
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
