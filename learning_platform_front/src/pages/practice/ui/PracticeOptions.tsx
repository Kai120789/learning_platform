import { useState } from "react"
import { useTranslation } from "react-i18next"
import { format } from "date-fns"
import { Clock, SlidersHorizontal } from "lucide-react"
import { practiceApi, type Practice, type Settings } from "@/entities/practice/api"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { Switch } from "@/shared/ui/switch"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"

function local(value?: string | null) {
    return value ? format(new Date(value), "yyyy-MM-dd'T'HH:mm") : ""
}
export function PracticeOptions({ row, reload }: { row: Practice; reload: () => void }) {
    const { t } = useTranslation()
    const [mode, setMode] = useState<"settings" | "dates" | null>(null)
    const [busy, setBusy] = useState(false)
    const [failed, setFailed] = useState(false)
    const [settings, setSettings] = useState<Settings>(row.practice_settings!)
    const [start, setStart] = useState(local(row.start_time))
    const [end, setEnd] = useState(local(row.end_time))
    function open(next: "dates" | "settings") {
        setFailed(false)
        setSettings(row.practice_settings!)
        setStart(local(row.start_time))
        setEnd(local(row.end_time))
        setMode(next)
    }
    return (
        <>
            <Button variant="outline" onClick={() => open("dates")}>
                <Clock />
                {t("practice.dates")}
            </Button>
            <Button variant="outline" onClick={() => open("settings")}>
                <SlidersHorizontal />
                {t("practice.settings")}
            </Button>
            {mode && (
                <Dialog
                    open
                    onOpenChange={(v) => {
                        if (!busy && !v) setMode(null)
                    }}
                >
                    <DialogContent className="sm:max-w-md" aria-describedby={undefined}>
                        <DialogHeader>
                            <DialogTitle>{t("practice." + mode)}</DialogTitle>
                        </DialogHeader>
                        <form
                            className="space-y-4"
                            onSubmit={async (e) => {
                                e.preventDefault()
                                if (busy) return
                                setBusy(true)
                                setFailed(false)
                                try {
                                    if (mode === "settings") await practiceApi.settings(row.id, settings)
                                    else
                                        await practiceApi.time(
                                            row.id,
                                            start === local(row.start_time) && row.start_time
                                                ? row.start_time
                                                : new Date(start).toISOString(),
                                            end ? new Date(end).toISOString() : null,
                                        )
                                    setMode(null)
                                    reload()
                                } catch {
                                    setFailed(true)
                                } finally {
                                    setBusy(false)
                                }
                            }}
                        >
                            {mode === "dates" ? (
                                <>
                                    <label className="grid gap-1.5">
                                        {t("practice.start")}
                                        <Input
                                            type="datetime-local"
                                            value={start}
                                            required
                                            onChange={(e) => setStart(e.target.value)}
                                        />
                                    </label>
                                    <label className="grid gap-1.5">
                                        {t("practice.end")}
                                        <Input
                                            type="datetime-local"
                                            value={end}
                                            min={start}
                                            onChange={(e) => setEnd(e.target.value)}
                                        />
                                    </label>
                                    {end && end <= start ? (
                                        <p className="text-destructive">{t("practice.invalidTime")}</p>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            {t("practice.zone")}{" "}
                                            {Intl.DateTimeFormat().resolvedOptions().timeZone}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    {(["max_attempts", "attempt_duration_min"] as const).map((field) => (
                                        <label key={field} className="grid gap-1.5">
                                            {t("practice." + field)}
                                            <Input
                                                type="number"
                                                placeholder={t("practice.unlimited")}
                                                min={1}
                                                value={settings[field] ?? ""}
                                                onChange={(e) =>
                                                    setSettings({
                                                        ...settings,
                                                        [field]: e.target.value
                                                            ? Number(e.target.value)
                                                            : null,
                                                    })
                                                }
                                            />
                                        </label>
                                    ))}
                                    {(["shuffle_questions", "show_result", "show_answers"] as const).map(
                                        (field) => (
                                            <label
                                                key={field}
                                                className="flex items-center justify-between gap-3"
                                            >
                                                {t("practice." + field)}
                                                <Switch
                                                    checked={settings[field]}
                                                    onCheckedChange={(value) =>
                                                        setSettings({ ...settings, [field]: value })
                                                    }
                                                />
                                            </label>
                                        ),
                                    )}
                                    <p className="rounded-lg bg-surface-2 p-3 text-sm text-muted-foreground">
                                        {t(
                                            settings.show_result
                                                ? settings.show_answers
                                                    ? "exercise.previewBoth"
                                                    : "exercise.previewResult"
                                                : settings.show_answers
                                                  ? "exercise.previewKeys"
                                                  : "exercise.previewNone",
                                        )}
                                    </p>
                                </>
                            )}
                            {failed && (
                                <p role="alert" className="text-destructive">
                                    {t("practice.failure")}
                                </p>
                            )}
                            <Button
                                className="w-full"
                                type="submit"
                                disabled={busy || Boolean(mode === "dates" && end && end <= start)}
                            >
                                {t("practice.save")}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </>
    )
}
