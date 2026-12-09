import { subjectTitle, subjectLabel } from "@/entities/subject/lib/subjectLabel"
import { getDateLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { format } from "date-fns"
import { CalendarClock, Plus, Search, Send, Users } from "lucide-react"
import { getLessonStart, isLessonActive, type LessonData } from "@/entities/lesson"
import { useCanEdit } from "@/entities/user"
import { useGroups, useLessons, useLessonTitles } from "@/features/lessonKit"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { AvatarStack, SubjectTag, subjectColor } from "@/shared/ui/ds"
import { CardGridSkeleton, ErrorState, EmptyState } from "@/shared/ui/States"
import { CreateGroupModal } from "@/widgets/createGroupModal"

export default function GroupsPage() {
    const { t } = useTranslation()
    const canEdit = useCanEdit()
    const [params, setParams] = useSearchParams()
    const { groups, isInitialLoading, hasError, reload } = useGroups()
    const { lessons } = useLessons()
    const describe = useLessonTitles()
    const [createOpen, setCreateOpen] = useState(false)
    const query = params.get("q") ?? ""
    const subject = params.get("subject") ?? ""

    const update = (key: string, value: string) => {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        setParams(next, { replace: true })
    }

    const nextLesson = useMemo(() => {
        const map = new Map<number, LessonData>()
        ;[...lessons].filter((lesson) => isLessonActive(lesson)).sort((a, b) => a.startTime.localeCompare(b.startTime)).forEach((lesson) => {
            const id = describe(lesson).group?.id
            if (id && !map.has(id)) map.set(id, lesson)
        })
        return map
    }, [describe, lessons])

    const subjects = [...new Map(groups.map((group) => [group.subject.id, subjectTitle(group.subject.title)])).entries()]
    const filtered = groups
        .filter((group) => !subject || String(group.subject.id) === subject)
        .filter((group) => group.title.toLowerCase().includes(query.trim().toLowerCase()))
    const students = new Set(groups.flatMap((group) => (group.users ?? []).map((user) => user.id))).size

    return (
        <PageContainer>
            <PageHeader
                title={canEdit ? t("interface.groups.studentsAndGroups") : t("interface.groups.myGroups")}
                description={groups.length ? `${t("interface.groups.groupCount", { count: groups.length })} · ${t("v2.groups.studentsCount", { count: students })}` : t("interface.groups.groupsWhereLessonsTakePlace")}
                actions={canEdit ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{t("interface.groups.newGroup")}</Button> : undefined}
            />

            {groups.length > 0 && (
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative sm:w-80">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                        <Input type="search" className="pl-9" placeholder={t("interface.groups.searchByName")} aria-label={t("interface.groups.searchGroups")} value={query} onChange={(e) => update("q", e.target.value)} />
                    </div>
                    {subjects.length > 1 && (
                        <NativeSelect aria-label={t("interface.groups.subject")} containerClassName="sm:w-56" value={subject} onChange={(e) => update("subject", e.target.value)}>
                            <option value="">{t("interface.groups.allSubjects")}</option>
                            {subjects.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                        </NativeSelect>
                    )}
                </div>
            )}

            {hasError ? <ErrorState onRetry={reload} /> : isInitialLoading ? (
                <CardGridSkeleton count={4} />
            ) : groups.length === 0 ? (
                <EmptyState
                    icon={<Users />}
                    title={t("interface.groups.noGroupsYet")}
                    description={canEdit ? t("interface.groups.createYourFirstGroupAndAdd") : t("interface.groups.yourGroupWillAppearHereWhen")}
                    action={canEdit ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{t("interface.groups.newGroup")}</Button> : undefined}
                />
            ) : filtered.length === 0 ? (
                <EmptyState compact title={t("interface.groups.noMatchesFound")} action={<Button variant="outline" onClick={() => setParams({}, { replace: true })}>{t("interface.groups.resetFilters")}</Button>} />
            ) : (
                <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((group) => {
                        const next = nextLesson.get(group.id)
                        const users = group.users ?? []
                        return (
                            <li key={group.id}>
                                <Link to={`/groups/${group.id}`} className="group relative flex h-full flex-col gap-5 overflow-hidden rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-input hover:shadow-soft">
                                    <span className="absolute inset-x-0 top-0 h-1" style={{ background: subjectColor(group.subject.id) }} aria-hidden />
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <h2 className="font-display text-[20px] leading-tight font-semibold">{group.title}</h2>
                                            <SubjectTag id={group.subject.id} title={subjectLabel(group.subject)} size="sm" className="mt-2" />
                                        </div>
                                        {group.tgGroupLink && <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-muted-foreground" title={t("interface.groups.telegramChatAvailable")}><Send className="size-4" aria-label={t("interface.groups.telegramChatAvailable")} /></span>}
                                    </div>
                                    {group.description && <p className="line-clamp-2 text-sm text-muted-foreground">{group.description}</p>}
                                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                                        <span className="flex items-center gap-2.5 text-sm">
                                            <AvatarStack size="xs" max={4} people={users.map((u) => ({ id: u.id, name: `${u.name} ${u.surname}` }))} />
                                            <span className="text-muted-foreground">{users.length}{t("interface.groups.students3")}</span>
                                        </span>
                                        <span className={next ? "inline-flex items-center gap-1.5 text-[13px] font-medium" : "text-[13px] text-muted-foreground"}>
                                            {next ? <><CalendarClock className="size-3.5 text-primary" aria-hidden /><span className="num">{format(getLessonStart(next), "EEEEEE d MMM, HH:mm", { locale: getDateLocale() })}</span></> : t("interface.groups.noLessons")}
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}

            {canEdit && <CreateGroupModal isOpen={createOpen} setIsOpen={setCreateOpen} />}
        </PageContainer>
    )
}
