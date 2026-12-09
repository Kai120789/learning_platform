import { useTranslation } from "react-i18next"
import { useEffect, useRef, useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getAllSubjects } from "@/entities/subject"
import { getUserData } from "@/entities/user"
import { loadGroupsByRole } from "@/entities/group"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserRole } from "@/entities/user"
import { cn } from "@/shared/lib/utils"
import { CommandPalette, Sidebar, Topbar } from "@/widgets/appShell"

const COLLAPSED_KEY = "sidebar-collapsed"

function readCollapsed() {
    try {
        return window.localStorage.getItem(COLLAPSED_KEY) === "true"
    } catch {
        return false
    }
}

export function MainLayout() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const role = useAppSelector(getUserRole)
    const [mobileOpen, setMobileOpen] = useState(false)
    const [collapsed, setCollapsed] = useState(readCollapsed)
    const [searchOpen, setSearchOpen] = useState(false)
    const menuButtonRef = useRef<HTMLButtonElement>(null)
    const mainRef = useRef<HTMLElement>(null)
    const { pathname } = useLocation()

    useEffect(() => {
        dispatch(getUserData())
    }, [dispatch])

    useEffect(() => {
        if (!role) return
        dispatch(getAllSubjects())
        const action = loadGroupsByRole(role)
        if (action) dispatch(action)
    }, [dispatch, role])

    // Move focus to the page on navigation so screen readers announce the new content.
    useEffect(() => {
        window.scrollTo({ top: 0 })
        mainRef.current?.focus({ preventScroll: true })
    }, [pathname])

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
                event.preventDefault()
                setSearchOpen((value) => !value)
            }
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [])

    useEffect(() => {
        if (!mobileOpen) return
        const button = menuButtonRef.current
        const previous = document.body.style.overflow
        document.body.style.overflow = "hidden"
        const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setMobileOpen(false) }
        window.addEventListener("keydown", onKey)
        return () => {
            document.body.style.overflow = previous
            window.removeEventListener("keydown", onKey)
            button?.focus()
        }
    }, [mobileOpen])

    const setCollapsedStored = (value: boolean) => {
        setCollapsed(value)
        try {
            window.localStorage.setItem(COLLAPSED_KEY, String(value))
        } catch {
            // ignore
        }
    }

    return (
        <div className="flex min-h-dvh bg-background">
            <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{t("interface.navigation.skipToContent")}</a>
            <Sidebar className="sticky top-0 hidden h-dvh lg:flex" collapsed={collapsed} onCollapsedChange={setCollapsedStored} />

            {/* Content sits in a white rounded panel on the grey canvas; inside it "background" = panel colour */}
            <div className="flex min-w-0 flex-1 flex-col lg:py-3 lg:pr-3">
                <div className="flex min-w-0 flex-1 flex-col bg-card [--background:var(--card)] lg:rounded-[20px] lg:border lg:border-border lg:shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                    <Topbar ref={menuButtonRef} onMenu={() => setMobileOpen(true)} menuExpanded={mobileOpen} onSearch={() => setSearchOpen(true)} />
                    <main id="main" ref={mainRef} tabIndex={-1} className="min-w-0 flex-1 outline-none">
                        <Outlet />
                    </main>
                </div>
            </div>

            <div
                aria-hidden
                onClick={() => setMobileOpen(false)}
                className={cn("fixed inset-0 z-40 bg-[#0c1210]/50 transition-opacity duration-300 lg:hidden", mobileOpen ? "opacity-100" : "pointer-events-none opacity-0")}
            />
            <Sidebar
                id="mobile-menu"
                inert={!mobileOpen}
                onClose={() => setMobileOpen(false)}
                onNavigate={() => setMobileOpen(false)}
                className={cn("fixed inset-y-0 left-0 z-50 shadow-2xl transition-transform duration-300 ease-out lg:hidden", mobileOpen ? "translate-x-0" : "-translate-x-full")}
            />

            <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
        </div>
    )
}
