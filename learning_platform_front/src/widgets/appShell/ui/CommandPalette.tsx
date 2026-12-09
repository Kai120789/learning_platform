import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { useTranslation } from "react-i18next"
import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight, CornerDownLeft, Search, Users, UserRound } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getAllGroups } from "@/entities/group"
import { getUserFullData } from "@/entities/user"
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/Dialog"
import { cn } from "@/shared/lib/utils"
import { navFor } from "../model/nav"

type Item = { id: string; label: string; hint?: string; group: string; to: string; icon: React.ComponentType<{ className?: string }> }

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const user = useAppSelector(getUserFullData)
    const storedGroups = useAppSelector(getAllGroups)
    const groups = useMemo(() => storedGroups ?? [], [storedGroups])
    const [query, setQuery] = useState("")
    const [active, setActive] = useState(0)

    const items = useMemo<Item[]>(() => {
        const pages = navFor(user?.user.role).flatMap((section) => section.items).map((item) => ({
            id: `p-${item.to}`, label: item.label, group: t("interface.navigation.pages"), to: item.to, icon: item.icon,
        }))
        const groupItems = groups.map((group) => ({
            id: `g-${group.id}`, label: group.title, hint: subjectTitle(group.subject.title), group: t("interface.navigation.groups"), to: `/groups/${group.id}`, icon: Users,
        }))
        const seen = new Set<number>()
        const people = groups.flatMap((group) => (group.users ?? []).filter((person) => !seen.has(person.id) && seen.add(person.id)).map((person) => ({
            id: `u-${person.id}`, label: `${person.name} ${person.surname}`, hint: group.title, group: t("interface.navigation.students"), to: `/groups/${group.id}`, icon: UserRound,
        })))
        return [...pages, ...groupItems, ...people]
    }, [groups, t, user?.user.role])

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        const list = q ? items.filter((item) => `${item.label} ${item.hint ?? ""}`.toLowerCase().includes(q)) : items.slice(0, 12)
        return list.slice(0, 30)
    }, [items, query])

    const go = (item?: Item) => {
        if (!item) return
        onOpenChange(false)
        setQuery("")
        navigate(item.to)
    }

    let lastGroup = ""
    return (
        <Dialog open={open} onOpenChange={(next) => { onOpenChange(next); if (!next) setQuery("") }}>
            <DialogContent showCloseButton={false} className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
                <DialogTitle className="sr-only">{t("interface.navigation.search")}</DialogTitle>
                <div className="flex items-center gap-3 border-b border-border px-4">
                    <Search className="size-5 text-muted-foreground" aria-hidden />
                    <input
                        autoFocus
                        value={query}
                        onChange={(event) => { setQuery(event.target.value); setActive(0) }}
                        onKeyDown={(event) => {
                            if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1)) }
                            if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
                            if (event.key === "Enter") go(filtered[active])
                        }}
                        placeholder={t("interface.navigation.pageGroupOrStudent")}
                        aria-label={t("interface.navigation.search")}
                        className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
                    />
                    <kbd className="num rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground">Esc</kbd>
                </div>
                <ul className="max-h-[360px] overflow-y-auto p-2" role="listbox" aria-label={t("interface.navigation.results")}>
                    {filtered.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted-foreground">{t("interface.navigation.noMatchesFound")}</li>}
                    {filtered.map((item, index) => {
                        const header = item.group !== lastGroup ? item.group : null
                        lastGroup = item.group
                        return (
                            <li key={item.id}>
                                {header && <p className="eyebrow px-3 pt-3 pb-1.5">{header}</p>}
                                <button
                                    type="button"
                                    role="option"
                                    aria-selected={index === active}
                                    onMouseEnter={() => setActive(index)}
                                    onClick={() => go(item)}
                                    className={cn("flex h-11 w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 text-left text-sm", index === active && "bg-secondary")}
                                >
                                    <item.icon className="size-4 text-muted-foreground" />
                                    <span className="flex-1 truncate">{item.label}</span>
                                    {item.hint && <span className="truncate text-xs text-muted-foreground">{item.hint}</span>}
                                    {index === active ? <CornerDownLeft className="size-3.5 text-muted-foreground" aria-hidden /> : <ArrowRight className="size-3.5 text-transparent" aria-hidden />}
                                </button>
                            </li>
                        )
                    })}
                </ul>
            </DialogContent>
        </Dialog>
    )
}
