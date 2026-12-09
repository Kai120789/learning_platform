import type { ReactNode } from "react"
import { AlertTriangle, Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Logo } from "@/widgets/appShell"

type EmptyStateProps = {
    icon?: ReactNode
    title: ReactNode
    description?: ReactNode
    action?: ReactNode
    className?: string
    compact?: boolean
}

export function EmptyState({ icon, title, description, action, className, compact }: EmptyStateProps) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-transparent text-center",
                compact ? "gap-1.5 px-4 py-8" : "gap-2 px-6 py-14",
                className,
            )}
        >
            {icon && (
                <div className="mb-1 flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-5">
                    {icon}
                </div>
            )}
            <p className="text-base font-medium">{title}</p>
            {description && <p className="max-w-md text-sm text-muted-foreground">{description}</p>}
            {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
        </div>
    )
}

type ErrorStateProps = {
    title?: ReactNode
    description?: ReactNode
    onRetry?: () => void
    className?: string
}

export function ErrorState({ title, description, onRetry, className }: ErrorStateProps) {
    const { t } = useTranslation()
    return (
        <div
            role="alert"
            className={cn(
                "flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-12 text-center",
                className,
            )}
        >
            <div className="mb-1 flex size-11 items-center justify-center rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]">
                <AlertTriangle className="size-5" />
            </div>
            <p className="text-base font-medium">{title ?? t("v2.state.errorTitle")}</p>
            <p className="max-w-md text-sm text-muted-foreground">{description ?? t("v2.state.errorText")}</p>
            {onRetry && (
                <Button variant="outline" className="mt-2" onClick={onRetry}>
                    {t("v2.state.retry")}
                </Button>
            )}
        </div>
    )
}

export function Skeleton({ className }: { className?: string }) {
    return <div aria-hidden className={cn("animate-pulse rounded-md bg-muted", className)} />
}

export function ListSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
    const { t } = useTranslation()
    return (
        <div className={cn("space-y-3 rounded-xl border border-border bg-card p-4", className)} aria-busy="true">
            <span className="sr-only">{t("common.loading")}</span>
            {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="flex items-center gap-3">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-3.5 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                </div>
            ))}
        </div>
    )
}

export function CardGridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
    return (
        <div className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)} aria-busy="true">
            {Array.from({ length: count }, (_, index) => (
                <div key={index} className="space-y-3 rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-12 rounded-full" />
                        <div className="flex-1 space-y-2">
                            <Skeleton className="h-3.5 w-2/3" />
                            <Skeleton className="h-3 w-1/3" />
                        </div>
                    </div>
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-4/5" />
                </div>
            ))}
        </div>
    )
}

export function FullScreenLoader() {
    const { t } = useTranslation()
    return (
        <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-secondary" aria-busy="true">
            <Logo />
            <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
            <span className="sr-only">{t("common.loading")}</span>
        </div>
    )
}

export function InlineLoader({ className }: { className?: string }) {
    return <div className={cn("mx-auto w-full max-w-5xl p-4 sm:p-6", className)}><ListSkeleton /></div>
}
