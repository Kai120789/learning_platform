import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router-dom"
import { getRoutePracticeDetail } from "@/app/router/routePaths"
import { mediaIDs, practiceApi, type Item, type Practice } from "@/entities/practice/api"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/shared/ui/Dialog"
import { Button } from "@/shared/ui/button"
import { Checkbox } from "@/shared/ui/Checkbox"
import { QuestionIcon } from "./QuestionType"
import { MathText } from "./Formula"

export function TemplatePicker({ row, items, close }: { row: Practice; items: Item[]; close: () => void }) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const [selected, setSelected] = useState(() => items.map((i) => i.id))
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [partial, setPartial] = useState<number>()
    const [copied, setCopied] = useState(0)
    const all = selected.length === items.length
    function open(id: number) {
        navigate(getRoutePracticeDetail(id, false))
    }
    async function create() {
        if (busy) return
        setBusy(true)
        setError(false)
        try {
            if (all) {
                const copy = await practiceApi.copy("/template/" + row.id, "create-practice")
                open(copy.id)
                return
            }
            const draft = await practiceApi.create(false, { title: row.title, description: row.description, subject_id: row.subject_id })
            setPartial(draft.id)
            for (const item of items.filter((item) => selected.includes(item.id))) {
                const { type, content, grading_type, max_score } = item
                await practiceApi.saveItem("/" + draft.id, undefined, {
                    type,
                    content,
                    grading_type,
                    max_score,
                    media_object_ids: mediaIDs(item),
                })
                setCopied((n) => n + 1)
            }
            open(draft.id)
        } catch {
            setError(true)
            setBusy(false)
        }
    }
    return (
        <Dialog
            open
            onOpenChange={(v) => {
                if (!v && !busy) close()
            }}
        >
            <DialogContent className="flex max-h-[88dvh] flex-col overflow-hidden sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle>{t("practice.use")}</DialogTitle>
                    <DialogDescription className="truncate">{row.title}</DialogDescription>
                </DialogHeader>
                {items.length > 0 && (
                    <>
                        <label className="flex items-center gap-3 font-medium">
                            <Checkbox
                                checked={all}
                                disabled={busy || !!partial}
                                onCheckedChange={(v) => setSelected(v ? items.map((i) => i.id) : [])}
                            />
                            {t("exercise.all")} ({selected.length}/{items.length})
                        </label>
                        <div className="min-h-0 divide-y overflow-y-auto rounded-xl border">
                            {items.map((item, i) => (
                                <label
                                    key={item.id}
                                    className="flex cursor-pointer items-center gap-3 px-3 py-3 hover:bg-accent/60"
                                >
                                    <Checkbox
                                        disabled={busy || !!partial}
                                        checked={selected.includes(item.id)}
                                        onCheckedChange={(v) =>
                                            setSelected((prev) =>
                                                v ? [...prev, item.id] : prev.filter((id) => id !== item.id),
                                            )
                                        }
                                    />
                                    <div className="min-w-0">
                                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <QuestionIcon kind={item.type} />
                                            {i + 1}. {t("practice." + item.type)}
                                        </span>
                                        <span className="mt-1 line-clamp-2 text-sm [overflow-wrap:anywhere]">
                                            <MathText text={String(item.content.text ?? "")} />
                                        </span>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </>
                )}
                {error ? (
                    <p role="alert" className="text-sm text-destructive">
                        {partial ? t("exercise.partial", { n: copied }) : t("practice.failure")}
                    </p>
                ) : (
                    <p className="text-sm text-muted-foreground">{t("exercise.copyHint")}</p>
                )}
                <DialogFooter>
                    <Button disabled={busy} variant="outline" onClick={close}>
                        {t("practice.cancel")}
                    </Button>
                    {error && partial ? (
                        <Button onClick={() => open(partial)}>{t("exercise.openCopy")}</Button>
                    ) : (
                        <Button disabled={busy || (!selected.length && !all)} onClick={create}>
                            {busy ? t("practice.saving") : t("practice.create")}
                            {busy && !all && " " + copied + "/" + selected.length}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
