import { useTranslation } from "react-i18next"
import { NavLink } from "react-router-dom"
import { ChevronsLeft, ChevronsRight, X } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { cn } from "@/shared/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui/Tooltip"
import { PersonAvatar } from "@/shared/ui/ds"
import { navFor, roleLabel } from "../model/nav"
import { Logo } from "./Logo"

type SidebarProps = {
    collapsed?: boolean
    onCollapsedChange?: (value: boolean) => void
    onNavigate?: () => void
    onClose?: () => void
    className?: string
    id?: string
    inert?: boolean
}

export function Sidebar({ collapsed = false, onCollapsedChange, onNavigate, onClose, className, id, inert }: SidebarProps) {
    const { t } = useTranslation()
    const user = useAppSelector(getUserFullData)
    const sections = navFor(user?.user.role)
    const name = [user?.userInfo.name, user?.userInfo.surname].filter(Boolean).join(" ")

    return (
        <aside
            id={id}
            inert={inert}
            aria-label={t("interface.navigation.mainMenu")}
            className={cn(
                "flex h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
                collapsed ? "w-[66px]" : "w-[248px]",
                className,
            )}
        >
            <div className="flex h-16 shrink-0 items-center justify-between px-[17px] lg:h-[76px] lg:pt-3">
                <Logo compact={collapsed} />
                {onClose && (
                    <button type="button" onClick={onClose} aria-label={t("interface.navigation.closeMenu")} className="flex size-10 items-center justify-center rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-hover">
                        <X className="size-5" />
                    </button>
                )}
                {onCollapsedChange && !collapsed && !onClose && (
                    <button type="button" onClick={() => onCollapsedChange(true)} aria-label={t("interface.navigation.collapseMenu")} className="flex size-8 items-center justify-center rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-hover hover:text-sidebar-foreground">
                        <ChevronsLeft className="size-4" />
                    </button>
                )}
            </div>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 pt-2 pb-4">
                {sections.map((section, sectionIndex) => (
                    <div key={sectionIndex} className="space-y-0.5">
                        {section.title && (collapsed ? (
                            <div className="flex h-[22px] items-center px-3 pb-1.5" aria-hidden><span className="h-px w-[18px] bg-sidebar-foreground/20" /></div>
                        ) : (
                            <p className="h-[22px] px-3 pb-1.5 text-xs font-medium text-sidebar-foreground/55">{section.title}</p>
                        ))}
                        {section.items.map((item) => {
                            const link = (
                                <NavLink
                                    key={item.to}
                                    to={item.to}
                                    end={item.end}
                                    onClick={onNavigate}
                                    aria-label={collapsed ? item.label : undefined}
                                    className={({ isActive }) => cn(
                                        "group relative flex h-9 items-center rounded-lg text-[14px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                                        "gap-3 px-3",
                                        isActive
                                            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground shadow-[var(--nav-active-shadow)]"
                                            : "text-sidebar-foreground hover:bg-sidebar-hover",
                                    )}
                                >
                                    {({ isActive }) => (
                                        <>
                                            {isActive && (
                                                <span
                                                    aria-hidden
                                                    className="pointer-events-none absolute inset-0 rounded-lg shadow-[inset_3px_0_0_0_var(--sidebar-primary)]"
                                                />
                                            )}
                                            <item.icon className={cn("size-[18px] shrink-0", isActive ? "text-sidebar-primary" : "opacity-70")} aria-hidden />
                                            {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                                            {!collapsed && item.badge ? (
                                                <span className="num min-w-5 rounded-full bg-sidebar-primary px-1.5 text-center text-[11px] leading-5 font-semibold text-sidebar-primary-foreground">{item.badge}</span>
                                            ) : null}
                                            {collapsed && item.badge ? <span className="absolute top-1.5 left-[30px] size-2 rounded-full bg-sidebar-primary" aria-hidden /> : null}
                                        </>
                                    )}
                                </NavLink>
                            )
                            return collapsed ? (
                                <Tooltip key={item.to}>
                                    <TooltipTrigger asChild><span className="block">{link}</span></TooltipTrigger>
                                    <TooltipContent side="right" sideOffset={10}>{item.label}</TooltipContent>
                                </Tooltip>
                            ) : link
                        })}
                    </div>
                ))}
            </nav>

            <div className="shrink-0 space-y-3 border-t border-sidebar-border p-3">
                {onCollapsedChange && collapsed && (
                    <button type="button" onClick={() => onCollapsedChange(false)} aria-label={t("interface.navigation.expandMenu")} className="flex h-10 w-full items-center justify-center rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-hover hover:text-sidebar-foreground">
                        <ChevronsRight className="size-4" />
                    </button>
                )}
                {user && (
                    <div className="flex items-center gap-3 rounded-xl px-[5px] py-1.5">
                        <PersonAvatar name={name || user.user.email} id={user.user.userID} src={user.userInfo.avatar} size="sm" />
                        {!collapsed && (
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{name || user.user.email}</p>
                                <p className="truncate text-xs text-sidebar-foreground/55">{roleLabel[user.user.role] ?? user.user.role}</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </aside>
    )
}
