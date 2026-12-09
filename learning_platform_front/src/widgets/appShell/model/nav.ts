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
                { to: "/", label: "Главная", icon: Home, end: true },
                { to: "/schedule", label: "Расписание", icon: Calendar },
                { to: "/groups", label: "Группы", icon: Users },
                { to: "/tutors", label: "Репетиторы", icon: UserRound },
            ],
        },
        {
            title: "Услуги",
            items: [
                { to: "/services", label: "Предложения", icon: Megaphone },
                { to: "/orders", label: "Заказы", icon: ShoppingCart },
            ],
        },
        {
            title: "Обучение",
            items: [
                { to: "/practices", label: "Практика", icon: ClipboardCheck },
                { to: "/courses", label: "Курсы", icon: Library },
                { to: "/homework", label: "Задания", icon: ClipboardCheck },
                { to: "/materials", label: "Материалы", icon: BookOpen },
                ...(teaches ? [
                    { to: "/boards", label: "Доски", icon: PenLine },
                    { to: "/analytics", label: "Аналитика", icon: BarChart3 },
                ] : []),
            ],
        },
    ]
    if (isAdmin) {
        sections.push({
            title: "Управление",
            items: [
                { to: "/admin", label: "Обзор платформы", icon: LayoutDashboard, end: true },
                { to: "/admin/users", label: "Пользователи", icon: ShieldCheck },
                { to: "/admin/subjects", label: "Предметы", icon: Shapes },
            ],
        })
    }
    return sections
}

export const roleLabel: Record<string, string> = {
    STUDENT: "Ученик",
    TUTOR: "Репетитор",
    ADMIN: "Администратор",
}
