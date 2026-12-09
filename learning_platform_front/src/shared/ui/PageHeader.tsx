import { useTranslation } from "react-i18next"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { ChevronRight } from "lucide-react"
import { cn } from "@/shared/lib/utils"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"

export type Breadcrumb = { label: string; to?: string }

type PageHeaderProps = {
    title: ReactNode
    description?: ReactNode
    eyebrow?: ReactNode
    actions?: ReactNode
    breadcrumbs?: Breadcrumb[]
    documentTitle?: string
    className?: string
}

export function PageHeader({ title, description, eyebrow, actions, breadcrumbs, documentTitle, className }: PageHeaderProps) {
    const { t } = useTranslation()
    useDocumentTitle(documentTitle ?? (typeof title === "string" ? title : undefined))

    return (
        <header className={cn("animate-rise space-y-3", className)}>
            {breadcrumbs && breadcrumbs.length > 0 && (
                <nav aria-label={t("interface.common.sectionNavigation")} className="flex min-w-0 flex-wrap items-center gap-1 text-[13px] text-muted-foreground">
                    {breadcrumbs.map((crumb, index) => (
                        <span key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1">
                            {index > 0 && <ChevronRight className="size-3.5 shrink-0 opacity-60" aria-hidden />}
                            {crumb.to ? (
                                <Link to={crumb.to} className="truncate rounded hover:text-foreground hover:underline">{crumb.label}</Link>
                            ) : (
                                <span className="truncate text-foreground" aria-current="page">{crumb.label}</span>
                            )}
                        </span>
                    ))}
                </nav>
            )}
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div className="min-w-0 space-y-1">
                    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
                    <h1 className="font-display text-[24px] leading-tight font-semibold md:text-[26px]">{title}</h1>
                    {description && <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>}
                </div>
                {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
        </header>
    )
}

export function PageContainer({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <div className={cn("mx-auto w-full max-w-[1320px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8", className)}>
            {children}
        </div>
    )
}
