import { createContext, useContext, type ReactNode } from "react"

export type ConfirmOptions = {
    title: ReactNode
    description?: ReactNode
    confirmText: string
    cancelText?: string
    tone?: "danger" | "danger-outline" | "default"
}

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>

export const ConfirmContext = createContext<ConfirmFn | null>(null)

export function useConfirm(): ConfirmFn {
    const confirm = useContext(ConfirmContext)
    if (!confirm) throw new Error("useConfirm must be used inside ConfirmProvider")
    return confirm
}
