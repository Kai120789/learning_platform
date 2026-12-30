import { useState } from "react"
import { useTranslation } from "react-i18next"
import { ReorderHandle } from "./ReorderHandle"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { cn } from "@/shared/lib/utils"

type Props = {
    index: number
    total: number
    preview: boolean
    disabled: boolean
    onMove: (to: number) => void
}

export function QuestionNumber({ index, total, preview, disabled, onMove }: Props) {
    const { t } = useTranslation()
    const [value, setValue] = useState<string | null>(null)
    const badge =
        "num grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-sm font-semibold text-accent-foreground"
    if (preview || total < 2) return <span className={badge}>{index + 1}</span>

    const title = t("practice.moveTitle", { number: index + 1 })
    const position = Number(value)
    const valid = /^\d+$/.test(value ?? "") && position >= 1 && position <= total
    return (
        <>
            <ReorderHandle
                index={index}
                total={total}
                label={title}
                hint={t("practice.moveHint")}
                cardHint={t("practice.dragQuestion")}
                className={cn(badge, "hover:ring-1 hover:ring-primary/40")}
                disabled={disabled}
                onMove={onMove}
                onClick={() => setValue(String(index + 1))}
            >
                {index + 1}
            </ReorderHandle>
            {value !== null && (
                <Dialog
                    open
                    onOpenChange={(open) => {
                        if (!open) setValue(null)
                    }}
                >
                    <DialogContent className="sm:max-w-[340px]">
                        <DialogHeader>
                            <DialogTitle>{title}</DialogTitle>
                        </DialogHeader>
                        <form
                            className="grid gap-4"
                            onSubmit={(event) => {
                                event.preventDefault()
                                if (!valid || position === index + 1 || disabled) return
                                setValue(null)
                                onMove(position - 1)
                            }}
                        >
                            <label className="grid gap-2">
                                <span className="font-medium">{t("practice.newPosition")}</span>
                                <Input
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={value}
                                    aria-invalid={Boolean(value) && !valid}
                                    onFocus={(event) => event.target.select()}
                                    onChange={(event) => setValue(event.target.value)}
                                />
                            </label>
                            <DialogDescription
                                className={cn("-mt-2 text-xs", value && !valid && "text-destructive")}
                            >
                                {t("practice.positionRange", { max: total })}
                            </DialogDescription>
                            <div className="flex flex-wrap justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setValue(null)}>
                                    {t("practice.cancel")}
                                </Button>
                                <Button type="submit" disabled={!valid || position === index + 1 || disabled}>
                                    {t("practice.move")}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            )}
        </>
    )
}
