import { useState } from "react"
import { useTranslation } from "react-i18next"
import { CheckCircle2, ChevronDown, Loader2, RotateCw, X, XCircle } from "lucide-react"
import { formatFileSize } from "@/entities/material"
import { cn } from "@/shared/lib/utils"
import type { UploadItem } from "../model/types"

type UploadPanelProps = {
    items: UploadItem[]
    onRetry: (id: string) => void
    onClear: () => void
}

export function UploadPanel({ items, onRetry, onClear }: UploadPanelProps) {
    const { t } = useTranslation()
    const [collapsed, setCollapsed] = useState(false)
    if (items.length === 0) return null

    const done = items.filter((item) => item.status === "done").length
    const failed = items.filter((item) => item.status === "error").length
    const busy = items.some((item) => item.status === "uploading" || item.status === "queued")

    return (
        <section
            aria-live="polite"
            className="overflow-hidden rounded-xl border border-border bg-card"
        >
            <header className="flex items-center gap-2 border-b border-border px-3 py-2.5">
                <span className="flex-1 text-sm font-semibold">
                    {busy
                        ? t("v2.materials.uploading", { done, total: items.length })
                        : failed
                            ? t("v2.materials.uploadedWithErrors", { done, failed })
                            : t("v2.materials.uploaded", { count: done })}
                </span>
                <button
                    type="button"
                    onClick={() => setCollapsed((value) => !value)}
                    className="flex size-8 items-center justify-center rounded-md hover:bg-muted"
                    aria-label={collapsed ? t("v2.common.expand") : t("v2.common.collapse")}
                >
                    <ChevronDown className={cn("size-4 transition-transform", collapsed && "rotate-180")} />
                </button>
                {!busy && (
                    <button type="button" onClick={onClear} className="flex size-8 items-center justify-center rounded-md hover:bg-muted" aria-label={t("v2.common.close")}>
                        <X className="size-4" />
                    </button>
                )}
            </header>
            {!collapsed && (
                <ul className="max-h-40 divide-y divide-border overflow-y-auto">
                    {items.map((item) => (
                        <li key={item.id} className="flex items-center gap-2.5 px-3 py-2">
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm">{item.file.name}</span>
                                <span className={cn("block text-xs", item.status === "error" ? "text-destructive" : "text-muted-foreground")}>
                                    {item.status === "error" ? t("v2.materials.uploadFailed") : formatFileSize(item.file.size)}
                                </span>
                                {item.status === "uploading" && (
                                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                                        <span className="block h-full w-1/3 animate-[upload_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
                                    </span>
                                )}
                            </span>
                            {item.status === "uploading" && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />}
                            {item.status === "queued" && <span className="text-xs text-muted-foreground">{t("v2.materials.queued")}</span>}
                            {item.status === "done" && <CheckCircle2 className="size-4 text-[var(--status-ok-fg)]" aria-label={t("v2.materials.done")} />}
                            {item.status === "error" && (
                                <>
                                    <XCircle className="size-4 text-destructive" aria-hidden />
                                    <button
                                        type="button"
                                        onClick={() => onRetry(item.id)}
                                        className="flex size-8 items-center justify-center rounded-md text-primary hover:bg-muted"
                                        aria-label={t("v2.state.retry")}
                                    >
                                        <RotateCw className="size-4" />
                                    </button>
                                </>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
