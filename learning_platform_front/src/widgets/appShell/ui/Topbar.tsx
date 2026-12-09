import { translate } from "@/shared/lib/translate"
import { forwardRef } from "react"
import { useNavigate } from "react-router-dom"
import { LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { resetStore } from "@/shared/lib/resetStore"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/shared/ui/DropdownMenu"
import { PersonAvatar } from "@/shared/ui/ds"
import { useThemeToggle } from "@/widgets/themeSwitch"
import { logout } from "@/widgets/dropdownMenu/api/logout"
import { roleLabel } from "../model/nav"
import { Logo } from "./Logo"
import { NotificationsPopover } from "./NotificationsPopover"

type TopbarProps = { onMenu: () => void; menuExpanded: boolean; onSearch: () => void }

export const Topbar = forwardRef<HTMLButtonElement, TopbarProps>(({ onMenu, menuExpanded, onSearch }, menuRef) => {
    const user = useAppSelector(getUserFullData)
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const { isDark, toggleTheme } = useThemeToggle()
    const name = [user?.userInfo.name, user?.userInfo.surname].filter(Boolean).join(" ")
    const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform)

    const signOut = async () => {
        await dispatch(logout())
        dispatch(resetStore())
        navigate("/welcome")
    }

    return (
        <header className="sticky top-0 z-30 border-b border-border bg-topbar/90 backdrop-blur-md lg:static lg:rounded-t-[20px]">
            <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-2 px-4 sm:px-6 lg:px-8">
                <button
                    ref={menuRef}
                    type="button"
                    onClick={onMenu}
                    aria-label={translate("interface.navigation.openMenu")}
                    aria-expanded={menuExpanded}
                    aria-controls="mobile-menu"
                    className="flex size-10 items-center justify-center rounded-[10px] hover:bg-secondary lg:hidden"
                >
                    <Menu className="size-5" />
                </button>
                <Logo className="mr-2 lg:hidden" compact />

                <button
                    type="button"
                    onClick={onSearch}
                    className="group flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg border border-[var(--search-border)] bg-[var(--search)] px-3 text-left text-sm text-muted-foreground transition-colors hover:border-border sm:max-w-md"
                >
                    <Search className="size-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{translate("interface.navigation.findAPageGroupOrStudent")}</span>
                    <kbd className="num hidden rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] sm:inline">{isMac ? "⌘" : "Ctrl"} K</kbd>
                </button>

                <div className="ml-auto flex items-center gap-1">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={isDark ? translate("interface.navigation.lightTheme") : translate("interface.navigation.darkTheme")}
                        className="hidden size-10 cursor-pointer items-center justify-center rounded-[10px] text-foreground/80 hover:bg-secondary hover:text-foreground sm:flex"
                    >
                        {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
                    </button>
                    <NotificationsPopover />
                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger
                            aria-label={translate("interface.navigation.profileMenu")}
                            className="ml-1 flex cursor-pointer items-center gap-2.5 rounded-full p-0.5 pr-0.5 transition-colors hover:bg-secondary md:pr-3"
                        >
                            <PersonAvatar name={name || "?"} id={user?.user.userID} src={user?.userInfo.avatar} size="sm" />
                            <span className="hidden text-left leading-tight md:block">
                                <span className="block max-w-36 truncate text-sm font-medium">{user?.userInfo.name ?? ""}</span>
                                <span className="block text-[11px] text-muted-foreground">{roleLabel[user?.user.role ?? ""] ?? ""}</span>
                            </span>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" sideOffset={8} className="w-60">
                            <div className="px-2.5 py-2">
                                <p className="truncate text-sm font-semibold">{name}</p>
                                <p className="truncate text-xs text-muted-foreground">{user?.user.email}</p>
                            </div>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="h-9 cursor-pointer gap-2.5" onClick={() => navigate("/profile")}><User className="size-4" />{translate("interface.navigation.profile")}</DropdownMenuItem>
                            <DropdownMenuItem className="h-9 cursor-pointer gap-2.5" onClick={() => navigate("/settings")}><Settings className="size-4" />{translate("interface.navigation.settings")}</DropdownMenuItem>
                            <DropdownMenuItem className="h-9 cursor-pointer gap-2.5 sm:hidden" closeOnClick={false} onClick={toggleTheme}>
                                {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}{isDark ? translate("interface.navigation.lightTheme") : translate("interface.navigation.darkTheme")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" className="h-9 cursor-pointer gap-2.5" onClick={signOut}>
                                <LogOut className="size-4" />{translate("interface.navigation.signOut")}</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    )
})
Topbar.displayName = "Topbar"
