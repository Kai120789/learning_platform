import { translate } from "@/shared/lib/translate"
import { BarChart3, BookOpen, Calendar, ClipboardCheck, Home, LayoutDashboard, Library, Megaphone, PenLine, Shapes, ShieldCheck, ShoppingCart, UserRound, Users, type LucideIcon } from "lucide-react"
import { UserRoleEnum } from "@/shared/enums/user"

export type NavItem = { to: string; label: string; icon: LucideIcon; badge?: number; end?: boolean }
export type NavSection = { title?: string; items: NavItem[] }

/** Sections follow the main frontend's menu: main, services, studying (without dropdowns). */
/** Sections follow the main frontend's menu (main · services · studying), without dropdowns. */
export function navFor(role?: UserRoleEnum | string): NavSection[] {
    const isAdmin = role === UserRoleEnum.ADMIN
    const teaches = isAdmin || role === UserRoleEnum.TUTOR
    const sections: NavSection[] = [
        {
            items: [
                { to: "/", label: translate("interface.navigation.home"), icon: Home, end: true },
                { to: "/schedule", label: translate("interface.navigation.schedule"), icon: Calendar },
                { to: "/groups", label: translate("interface.navigation.groups"), icon: Users },
                { to: "/tutors", label: translate("interface.navigation.tutors"), icon: UserRound },
            ],
        },
        {
            title: translate("interface.navigation.services"),
            items: [
                { to: "/services", label: translate("interface.navigation.listings"), icon: Megaphone },
                { to: "/orders", label: translate("interface.navigation.orders"), icon: ShoppingCart },
            ],
        },
        {
            title: translate("interface.navigation.learning"),
            items: [
                { to: "/practices", label: translate("interface.navigation.practice"), icon: ClipboardCheck },
                { to: "/courses", label: translate("interface.navigation.courses"), icon: Library },
                { to: "/homework", label: translate("interface.navigation.assignments"), icon: ClipboardCheck },
                { to: "/materials", label: translate("interface.navigation.materials"), icon: BookOpen },
                ...(teaches ? [
                    { to: "/boards", label: translate("interface.navigation.whiteboards"), icon: PenLine },
                    { to: "/analytics", label: translate("interface.navigation.analytics"), icon: BarChart3 },
                ] : []),
            ],
        },
    ]
    if (isAdmin) {
        sections.push({
            title: translate("interface.navigation.administration"),
            items: [
                { to: "/admin", label: translate("interface.navigation.platformOverview"), icon: LayoutDashboard, end: true },
                { to: "/admin/users", label: translate("interface.navigation.users"), icon: ShieldCheck },
                { to: "/admin/subjects", label: translate("interface.navigation.subjects"), icon: Shapes },
            ],
        })
    }
    return sections
}

export const roleLabel: Record<string, string> = {
    get STUDENT() { return translate("interface.navigation.student") },
    get TUTOR() { return translate("interface.navigation.tutor") },
    get ADMIN() { return translate("interface.navigation.administrator") },
}
