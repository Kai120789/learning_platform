import { useCallback, useRef, useState, type ReactNode } from "react"
import { ConfirmContext, type ConfirmFn, type ConfirmOptions } from "./confirmContext"
import { useTranslation } from "react-i18next"
import { Button } from "@/shared/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/shared/ui/Dialog"

export function ConfirmProvider({ children }: { children: ReactNode }) {
    const { t } = useTranslation()
    const [options, setOptions] = useState<ConfirmOptions | null>(null)
    const resolver = useRef<((value: boolean) => void) | null>(null)

    const confirm = useCallback<ConfirmFn>((next) => {
        resolver.current?.(false)
        setOptions(next)
        return new Promise<boolean>((resolve) => {
            resolver.current = resolve
        })
    }, [])

    const close = (value: boolean) => {
        resolver.current?.(value)
        resolver.current = null
        setOptions(null)
    }

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <Dialog open={options !== null} onOpenChange={(open) => { if (!open) close(false) }}>
                <DialogContent className="sm:max-w-md" role="alertdialog">
                    {options && (
                        <>
                            <DialogHeader>
                                <DialogTitle>{options.title}</DialogTitle>
                            </DialogHeader>
                            {options.description && (
                                <DialogDescription>{options.description}</DialogDescription>
                            )}
                            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <Button variant="outline" autoFocus onClick={() => close(false)}>
                                    {options.cancelText ?? t("v2.common.cancel")}
                                </Button>
                                <Button
                                    variant={options.tone === "danger" ? "destructive" : "default"}
                                    onClick={() => close(true)}
                                >
                                    {options.confirmText}
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </ConfirmContext.Provider>
    )
}

