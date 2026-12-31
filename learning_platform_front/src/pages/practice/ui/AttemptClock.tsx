import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Timer, AlarmClock } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/shared/ui/Dialog"
import { cn } from "@/shared/lib/utils"

type Props = {
    end: string
    started: string
    offset: number
    warningKey: string
    unsolved: number
    suspended: boolean
    onExpire: () => void
}

export function AttemptClock({ end, started, offset, warningKey, unsolved, suspended, onExpire }: Props) {
    const { t } = useTranslation()
    const [now, setNow] = useState(Date.now)
    const [dismissed, setDismissed] = useState(() => {
        try {
            return sessionStorage.getItem(warningKey) === "1"
        } catch {
            return false
        }
    })
    const deadline = Date.parse(end)
    const seconds = Math.max(0, Math.ceil((deadline - now - offset) / 1000))
    const urgent = seconds <= 300
    const warn = urgent && seconds > 0 && !dismissed && !suspended && deadline - Date.parse(started) >= 300000
    useEffect(() => {
        const tick = () => setNow(Date.now())
        const id = window.setInterval(tick, 500)
        document.addEventListener("visibilitychange", tick)
        window.addEventListener("pageshow", tick)
        return () => {
            window.clearInterval(id)
            document.removeEventListener("visibilitychange", tick)
            window.removeEventListener("pageshow", tick)
        }
    }, [])
    useEffect(() => {
        if (seconds === 0) onExpire()
    }, [seconds, onExpire])
    function dismiss() {
        setDismissed(true)
        try {
            sessionStorage.setItem(warningKey, "1")
        } catch {
            /* The warning stays dismissed until reload. */
        }
    }
    const parts = [Math.floor(seconds / 60) % 60, seconds % 60]
    if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600))
    const time = parts.map((v) => String(v).padStart(2, "0")).join(":")
    return (
        <>
            <span
                role="timer"
                className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold tabular-nums",
                    urgent
                        ? "bg-red-50 text-red-700 dark:bg-red-400/10 dark:text-red-300"
                        : "bg-accent text-accent-foreground",
                )}
            >
                <Timer className="size-4" />
                {time}
            </span>
            <Dialog
                open={warn}
                onOpenChange={(open) => {
                    if (!open) dismiss()
                }}
            >
                <DialogContent className="sm:max-w-[430px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlarmClock className="size-5 text-destructive" />
                            {t("grading.soon")}
                        </DialogTitle>
                        <DialogDescription>{t("grading.warning")}</DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="font-medium">{t("grading.left")}</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {unsolved
                                    ? t("grading.unfinished", { n: unsolved })
                                    : t("grading.allAnswered")}
                            </p>
                        </div>
                        <span className="rounded-xl bg-red-50 px-3 py-2 text-2xl font-semibold tabular-nums text-red-700 dark:bg-red-400/10 dark:text-red-300">
                            {time}
                        </span>
                    </div>
                    <Button onClick={dismiss}>{t("grading.continue")}</Button>
                </DialogContent>
            </Dialog>
        </>
    )
}
