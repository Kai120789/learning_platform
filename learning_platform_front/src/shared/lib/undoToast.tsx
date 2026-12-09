import { toast } from "react-toastify"

type UndoToastOptions = {
    message: string
    undoLabel: string
    onCommit: () => void
    onUndo?: () => void
    delayMs?: number
}

/**
 * Shows "Done · Undo" toast. The real action (onCommit) runs only when the
 * toast closes without undo, so undo never needs a reverse request.
 */
export function showUndoToast({ message, undoLabel, onCommit, onUndo, delayMs = 6000 }: UndoToastOptions) {
    let undone = false
    toast(
        ({ closeToast }) => (
            <div className="flex w-full items-center justify-between gap-3">
                <span>{message}</span>
                <button
                    type="button"
                    className="shrink-0 cursor-pointer rounded-md px-2 py-1 text-sm font-semibold text-primary hover:bg-muted"
                    onClick={() => {
                        undone = true
                        onUndo?.()
                        closeToast?.()
                    }}
                >
                    {undoLabel}
                </button>
            </div>
        ),
        {
            autoClose: delayMs,
            closeOnClick: false,
            onClose: () => {
                if (!undone) onCommit()
            },
        },
    )
}
