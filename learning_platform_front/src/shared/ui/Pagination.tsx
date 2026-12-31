import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { PAGE_SIZE } from "@/shared/lib/usePageSearch"
import { cn } from "@/shared/lib/utils"
import { Button } from "./button"

type Props = {
    page: number
    count?: number
    onPage: (page: number) => void
    compact?: boolean
    disabled?: boolean
    className?: string
}

export function Pagination({ page, count, onPage, compact, disabled, className }: Props) {
    const { t } = useTranslation()
    const last = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))
    useEffect(() => {
        if (count != null && page > last && !disabled) onPage(last)
    }, [count, page, last, onPage, disabled])
    if (count == null || last <= 1 || page > last) return null
    const start = Math.max(1, Math.min(page - 1, last - 2))
    const pages = Array.from({ length: Math.min(last, 3) }, (_, i) => start + i)
    return (
        <nav
            aria-label={t("paging.pages")}
            className={cn("flex shrink-0 flex-wrap items-center justify-between gap-2 text-sm", className)}
        >
            <span className="num text-xs text-muted-foreground" aria-live="polite">
                {t("paging.range", {
                    from: (page - 1) * PAGE_SIZE + 1,
                    to: Math.min(page * PAGE_SIZE, count),
                    count,
                })}
            </span>
            <div className="flex items-center gap-1">
                {last > 3 && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className={compact ? "max-[385px]:hidden" : "max-sm:hidden"}
                        aria-label={t("paging.first")}
                        disabled={disabled || page <= 1}
                        onClick={() => onPage(1)}
                    >
                        <ChevronsLeft />
                    </Button>
                )}
                <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("paging.prev")}
                    disabled={disabled || page <= 1}
                    onClick={() => onPage(page - 1)}
                >
                    <ChevronLeft />
                </Button>
                {compact ? (
                    <span className="num px-1 text-[13px]">
                        {page} / {last}
                    </span>
                ) : (
                    pages.map((n) => (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            key={n}
                            aria-label={t("paging.page", { n })}
                            aria-current={n === page ? "page" : undefined}
                            className={cn(
                                "num min-w-8 px-1.5",
                                n === page && "bg-accent text-accent-foreground hover:bg-accent",
                            )}
                            disabled={disabled}
                            onClick={() => n !== page && onPage(n)}
                        >
                            {n}
                        </Button>
                    ))
                )}
                <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("paging.next")}
                    disabled={disabled || page >= last}
                    onClick={() => onPage(page + 1)}
                >
                    <ChevronRight />
                </Button>
                {last > 3 && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className={compact ? "max-[385px]:hidden" : "max-sm:hidden"}
                        aria-label={t("paging.lastPage")}
                        disabled={disabled || page >= last}
                        onClick={() => onPage(last)}
                    >
                        <ChevronsRight />
                    </Button>
                )}
            </div>
        </nav>
    )
}
