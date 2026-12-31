import { useEffect, useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { ArrowLeft, CheckCheck, CloudAlert, CloudCheck, LoaderCircle, Send } from "lucide-react"
import { useLibraryReturn } from "@/entities/practice/useLibrary"
import { getRoutePracticeDetail } from "@/app/router/routePaths"
import { practiceApi, type Attempt, type Session } from "@/entities/practice/api"
import { useAnswers } from "@/entities/practice/useAnswers"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/PageHeader"
import { AttemptClock } from "./AttemptClock"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { rememberQuestions } from "@/entities/practice/attemptQuestions"
import { complete, focusQuestion } from "@/entities/practice/questions"
import { AttemptLayout } from "./AttemptLayout"
import { AnswerFiles } from "./AnswerFiles"

export function AttemptPage({ session }: { session: Session }) {
    const { t } = useTranslation()
    const { practice, attempt } = session
    const navigate = useNavigate()
    const { state: routeState } = useLocation()
    const library = useLibraryReturn()
    const [confirming, setConfirming] = useState(false)
    const [timeoutError, setTimeoutError] = useState(false)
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
    useEffect(() => {
        if (!expired) return
        const controller = new AbortController()
        let retry: number | undefined
        async function verify() {
            try {
                const history = await practiceApi.read<Attempt[]>(
                    "/" + practice.id + "/attempt/my",
                    controller.signal,
                )
                if (controller.signal.aborted) return
                const final = history.find((row) => row.id === attempt.id)
                if (final && final.status !== "IN_PROGRESS") {
                    navigate(back + "?attempt=" + attempt.id, {
                        replace: true,
                        state: {
                            ...routeState,
                            timedOut: final.expires_at != null && final.submitted_at === final.expires_at,
                        },
                    })
                    return
                }
            } catch {
                if (controller.signal.aborted) return
                setTimeoutError(true)
            }
            retry = window.setTimeout(verify, 3000)
        }
        void verify()
        return () => {
            controller.abort()
            window.clearTimeout(retry)
        }
    }, [expired, practice.id, attempt.id, back, navigate, routeState])

    function submit() {
        if (locked || uploads) return
        if (invalid) {
            focusQuestion(invalid.id)
            return
        }
        setConfirming(true)
    }
    async function send() {
        if (locked || uploads) return
        setConfirming(false)
        setBusy(true)
        setFailed(false)
        try {
            const revision = await flush()
            const result = await practiceApi.submit(practice.id, attempt.id, revision)
            navigate(back + "?attempt=" + result.id, { replace: true, state: routeState })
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
                    { label: t("practice.practices"), to: library },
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
                    attempt.expires_at && (
                        <AttemptClock
                            end={attempt.expires_at}
                            offset={session.serverOffset ?? 0}
                            started={attempt.started_at}
                            unsolved={unsolved}
                            warningKey={[
                                "practice.warning",
                                userId,
                                practice.id,
                                attempt.id,
                                attempt.started_at,
                            ].join(":")}
                            suspended={busy || confirming || conflict || blocker.state === "blocked"}
                            onExpire={() => setExpired(true)}
                        />
                    )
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
                                <Button size="sm" variant="link" onClick={() => navigate(back, { state: routeState })}>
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
                    <Button variant="outline" onClick={() => navigate(back, { state: routeState })}>
                        <ArrowLeft />
                        {t("attempt.overview")}
                    </Button>
                    <Button disabled={locked || !!uploads} onClick={submit}>
                        <CheckCheck />
                        {t("attempt.send")}
                    </Button>
                </div>
            </AttemptLayout>
            <Dialog open={confirming && !expired} onOpenChange={setConfirming}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("attempt.submitTitle")}</DialogTitle>
                        <DialogDescription>
                            {unsolved ? t("attempt.incomplete", { n: unsolved }) : t("attempt.submitHint")}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button variant="outline" onClick={() => setConfirming(false)}>
                            {t("practice.cancel")}
                        </Button>
                        <Button disabled={locked || !!uploads} onClick={send}>
                            {t("attempt.send")}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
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
                        {t(
                            expired
                                ? timeoutError
                                    ? "grading.retry"
                                    : "grading.waiting"
                                : "attempt.leaveHint",
                        )}
                    </DialogDescription>
                    {expired ? (
                        <Button variant="outline" onClick={() => navigate(back, { replace: true, state: routeState })}>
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
