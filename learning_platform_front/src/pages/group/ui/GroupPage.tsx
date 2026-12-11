import { subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { CalendarPlus, Loader2, Send, Trash2, UserMinus, UserPlus } from "lucide-react"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getRouteGroups, getRouteLesson } from "@/app/router/routePaths"
import { deleteGroup, removeUserFromGroup, updateGroup, type GroupData } from "@/entities/group"
import { formatLessonWhen, isLessonActive } from "@/entities/lesson"
import { useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { useGroups, useLessons, useLessonTitles } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { showUndoToast } from "@/shared/lib/undoToast"
import { cn } from "@/shared/lib/utils"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { Checkbox } from "@/shared/ui/Checkbox"
import { useConfirm } from "@/shared/ui/confirmContext"
import { Input } from "@/shared/ui/Input"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { ErrorState, EmptyState, InlineLoader } from "@/shared/ui/States"
import { Textarea } from "@/shared/ui/Textarea"
import { AddUsersToGroupModal } from "@/widgets/addUsersToGroupModal"
import { CreateLessonModal } from "@/widgets/createLessonModal"
import { LessonsList } from "@/widgets/lessonsList"

type Tab = "students" | "lessons" | "settings"

export default function GroupPage() {
    const { t } = useTranslation()
    const { groupId } = useParams()
    const [params, setParams] = useSearchParams()
    const canEdit = useCanEdit()
    const { groups, isInitialLoading, hasError, reload } = useGroups()
    const group = groups.find((item) => item.id === Number(groupId))

    const tab = (params.get("tab") as Tab | null) ?? "students"
    const [addOpen, setAddOpen] = useState(params.get("addStudents") === "1")
    const [lessonFor, setLessonFor] = useState<number[] | null>(null)

    useEffect(() => {
        if (params.get("addStudents") === "1") {
            const next = new URLSearchParams(params)
            next.delete("addStudents")
            setParams(next, { replace: true })
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    if (hasError) return <ErrorState onRetry={reload} />
    if (!group) {
        if (isInitialLoading) return <InlineLoader className="min-h-[60vh]" />
        return (
            <PageContainer>
                <PageHeader title={t("v2.groups.notFound")} breadcrumbs={[{ label: t("groups.title"), to: getRouteGroups() }]} />
                <EmptyState
                    title={t("v2.groups.notFound")}
                    description={t("v2.groups.notFoundText")}
                    action={<Link to={getRouteGroups()} className={buttonVariants({ variant: "outline" })}>{t("v2.groups.toGroups")}</Link>}
                />
            </PageContainer>
        )
    }

    const tabs: { id: Tab; label: string }[] = [
        { id: "students", label: t("v2.groups.tabStudents", { count: group.users?.length ?? 0 }) },
        { id: "lessons", label: t("v2.groups.tabLessons") },
        ...(canEdit ? [{ id: "settings" as Tab, label: t("v2.groups.tabSettings") }] : []),
    ]

    const setTab = (next: Tab) => {
        const nextParams = new URLSearchParams(params)
        if (next === "students") nextParams.delete("tab")
        else nextParams.set("tab", next)
        setParams(nextParams, { replace: true })
    }

    return (
        <PageContainer>
            <PageHeader
                breadcrumbs={[{ label: t("groups.title"), to: getRouteGroups() }, { label: group.title }]}
                title={
                    <span className="flex flex-wrap items-center gap-2">
                        {group.title}
                        <span className="rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">{subjectTitle(group.subject.title)}</span>
                    </span>
                }
                documentTitle={group.title}
                description={group.description || t("v2.groups.studentsCount", { count: group.users?.length ?? 0 })}
                actions={
                    <>
                        {group.tgGroupLink && (
                            <a href={group.tgGroupLink} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
                                <Send className="size-4" />
                                {t("v2.groups.telegramChat")}
                            </a>
                        )}
                        {canEdit && (
                            <>
                                <Button
                                    variant="outline"
                                    disabled={(group.users?.length ?? 0) === 0}
                                    onClick={() => setLessonFor((group.users ?? []).map((user) => user.id))}
                                >
                                    <CalendarPlus className="size-4" />
                                    {t("lessons.create")}
                                </Button>
                                <Button onClick={() => setAddOpen(true)}>
                                    <UserPlus className="size-4" />
                                    {t("v2.groups.addStudents")}
                                </Button>
                            </>
                        )}
                    </>
                }
            />

            <div role="tablist" aria-label={t("v2.groups.sections")} className="flex gap-6 overflow-x-auto border-b border-border">
                {tabs.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === item.id}
                        onClick={() => setTab(item.id)}
                        className={cn(
                            "-mb-px cursor-pointer border-b-2 pb-2.5 text-sm whitespace-nowrap transition-colors",
                            tab === item.id ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === "students" && (
                <StudentsTab group={group} canEdit={canEdit} onAdd={() => setAddOpen(true)} onCreateLesson={setLessonFor} />
            )}
            {tab === "lessons" && <LessonsTab group={group} canEdit={canEdit} onCreate={() => setLessonFor((group.users ?? []).map((user) => user.id))} />}
            {tab === "settings" && canEdit && <SettingsTab key={group.id} group={group} />}

            {canEdit && (
                <>
                    <AddUsersToGroupModal isOpen={addOpen} setIsOpen={setAddOpen} groupID={group.id} existingUsers={group.users} />
                    {lessonFor && (
                        <CreateLessonModal isOpen setIsOpen={(open) => { if (!open) setLessonFor(null) }} presetUserIds={lessonFor} />
                    )}
                </>
            )}
        </PageContainer>
    )
}

function StudentsTab({
    group,
    canEdit,
    onAdd,
    onCreateLesson,
}: {
    group: GroupData
    canEdit: boolean
    onAdd: () => void
    onCreateLesson: (ids: number[]) => void
}) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const confirm = useConfirm()
    const locale = useDateLocale()
    const { lessons } = useLessons()
    const describe = useLessonTitles()
    const [hidden, setHidden] = useState<Set<number>>(new Set())
    const [selected, setSelected] = useState<Set<number>>(new Set())

    const users = (group.users ?? []).filter((user) => !hidden.has(user.id))
    const nextLesson = useMemo(() => (
        [...lessons]
            .filter((lesson) => isLessonActive(lesson) && describe(lesson).group?.id === group.id)
            .sort((a, b) => a.startTime.localeCompare(b.startTime))[0]
    ), [describe, group.id, lessons])

    const commitRemove = async (ids: number[]) => {
        for (const id of ids) {
            const response = await dispatch(removeUserFromGroup({ groupID: group.id, userID: id }))
            if (response.meta.requestStatus !== "fulfilled") {
                setHidden((prev) => {
                    const next = new Set(prev)
                    next.delete(id)
                    return next
                })
                dispatch(notificationActions.addNotification({ message: t("groups.removeUserError"), type: "error" }))
            }
        }
    }

    const removeWithUndo = (ids: number[], label: string) => {
        setHidden((prev) => new Set([...prev, ...ids]))
        setSelected(new Set())
        showUndoToast({
            message: label,
            undoLabel: t("v2.common.undo"),
            onUndo: () => setHidden((prev) => {
                const next = new Set(prev)
                ids.forEach((id) => next.delete(id))
                return next
            }),
            onCommit: () => void commitRemove(ids),
        })
    }

    const removeSelected = async () => {
        const ids = [...selected]
        const ok = await confirm({
            title: t("v2.groups.removeManyTitle", { count: ids.length, group: group.title }),
            description: t("v2.groups.removeManyText"),
            confirmText: t("v2.groups.removeManyConfirm", { count: ids.length }),
            tone: "danger",
        })
        if (ok) removeWithUndo(ids, t("v2.groups.removedMany", { count: ids.length }))
    }

    const toggle = (id: number) => setSelected((prev) => {
        const next = new Set(prev)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
    })

    if (users.length === 0) {
        return (
            <EmptyState
                icon={<UserPlus />}
                title={t("groups.emptyUsers")}
                description={canEdit ? t("v2.groups.emptyStudentsHint") : undefined}
                action={canEdit ? <Button onClick={onAdd}><UserPlus className="size-4" />{t("v2.groups.addStudents")}</Button> : undefined}
            />
        )
    }

    const allSelected = selected.size === users.length

    return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px] [&>*]:min-w-0">
            <div className="overflow-hidden rounded-xl border border-border bg-card">
                {canEdit && (
                    <div className="flex min-h-12 items-center gap-3 border-b border-border bg-muted/40 px-4 py-2">
                        <Checkbox
                            checked={allSelected}
                            onCheckedChange={() => setSelected(allSelected ? new Set() : new Set(users.map((user) => user.id)))}
                            aria-label={t("v2.common.selectAll")}
                        />
                        {selected.size > 0 ? (
                            <>
                                <span className="text-sm font-medium">{t("v2.common.selectedN", { count: selected.size })}</span>
                                <div className="ml-auto flex flex-wrap gap-2">
                                    <Button size="sm" variant="outline" onClick={() => onCreateLesson([...selected])}>
                                        <CalendarPlus className="size-3.5" />{t("v2.groups.lessonForSelected")}
                                    </Button>
                                    <Button size="sm" variant="outline" className="text-destructive" onClick={removeSelected}>
                                        <UserMinus className="size-3.5" />{t("v2.groups.remove")}
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <span className="text-xs font-semibold text-muted-foreground uppercase">{t("v2.groups.student")}</span>
                        )}
                    </div>
                )}
                <ul className="divide-y divide-border">
                    {users.map((user) => {
                        const handle = user.tgUsername?.replace(/^@/, "")
                        const name = `${user.name} ${user.surname}`.trim()
                        return (
                            <li key={user.id} className="flex items-center gap-3 px-4 py-2.5">
                                {canEdit && (
                                    <Checkbox
                                        checked={selected.has(user.id)}
                                        onCheckedChange={() => toggle(user.id)}
                                        aria-label={t("v2.common.selectItem", { name })}
                                    />
                                )}
                                <Avatar className="size-9">
                                    <AvatarFallback className="text-xs">{`${user.name[0] ?? ""}${user.surname[0] ?? ""}`.toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium">{name}</span>
                                    <span className="block truncate text-xs text-muted-foreground">{handle ? `@${handle}` : t("groups.noUsername")}</span>
                                </span>
                                {handle && (
                                    <a
                                        href={`https://t.me/${handle}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className={buttonVariants({ variant: "ghost", size: "icon" })}
                                        aria-label={t("v2.groups.writeTelegram", { name })}
                                    >
                                        <Send className="size-4" />
                                    </a>
                                )}
                                {canEdit && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-muted-foreground hover:text-destructive"
                                        aria-label={t("v2.groups.removeStudent", { name })}
                                        onClick={() => removeWithUndo([user.id], t("v2.groups.removedOne", { name, group: group.title }))}
                                    >
                                        <UserMinus className="size-4" />
                                    </Button>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </div>
            <aside className="space-y-4">
                <section className="rounded-xl border border-border bg-card p-4">
                    <h2 className="mb-2 text-sm font-semibold">{t("v2.groups.nextLesson")}</h2>
                    {nextLesson ? (
                        <>
                            <p className="text-sm font-medium first-letter:uppercase">{formatLessonWhen(nextLesson, t, locale)}</p>
                            <Link to={getRouteLesson(nextLesson.id)} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
                                {t("v2.lesson.openPage")} →
                            </Link>
                        </>
                    ) : (
                        <>
                            <p className="text-sm text-muted-foreground">{t("v2.groups.noLessons")}</p>
                            {canEdit && (
                                <Button variant="outline" size="sm" className="mt-2" onClick={() => onCreateLesson(users.map((user) => user.id))}>
                                    {t("v2.groups.schedule")}
                                </Button>
                            )}
                        </>
                    )}
                </section>
            </aside>
        </div>
    )
}

function LessonsTab({ group, canEdit, onCreate }: { group: GroupData; canEdit: boolean; onCreate: () => void }) {
    const { t } = useTranslation()
    const { lessons, isInitialLoading } = useLessons()
    const describe = useLessonTitles()
    const groupLessons = [...lessons]
        .filter((lesson) => describe(lesson).group?.id === group.id)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))

    if (isInitialLoading) return <InlineLoader />
    if (groupLessons.length === 0) {
        return (
            <EmptyState
                title={t("v2.groups.noLessonsTitle")}
                description={t("v2.groups.lessonsHint")}
                action={canEdit ? <Button onClick={onCreate}>{t("lessons.create")}</Button> : undefined}
            />
        )
    }
    return (
        <div className="space-y-3">
            <p className="text-xs text-muted-foreground">{t("v2.groups.lessonsHint")}</p>
            <LessonsList lessons={groupLessons} describe={describe} />
        </div>
    )
}

function SettingsTab({ group }: { group: GroupData }) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const navigate = useNavigate()
    const confirm = useConfirm()
    const [title, setTitle] = useState(group.title)
    const [description, setDescription] = useState(group.description ?? "")
    const [saving, setSaving] = useState(false)
    const dirty = title !== group.title || description !== (group.description ?? "")

    const save = async (event: React.FormEvent) => {
        event.preventDefault()
        if (!title.trim()) return
        setSaving(true)
        const response = await dispatch(updateGroup({ groupID: group.id, request: { title: title.trim(), description } }))
        setSaving(false)
        const ok = response.meta.requestStatus === "fulfilled"
        dispatch(notificationActions.addNotification({ message: t(ok ? "groups.updateSuccess" : "groups.updateError"), type: ok ? "success" : "error" }))
    }

    const remove = async () => {
        const ok = await confirm({
            title: t("v2.groups.deleteTitle", { group: group.title }),
            description: t("v2.groups.deleteText", { count: group.users?.length ?? 0 }),
            confirmText: t("v2.groups.deleteConfirm"),
            tone: "danger",
        })
        if (!ok) return
        const response = await dispatch(deleteGroup(group.id))
        if (response.meta.requestStatus === "fulfilled") {
            dispatch(notificationActions.addNotification({ message: t("groups.deleteSuccess"), type: "success" }))
            navigate(getRouteGroups(), { replace: true })
        } else {
            dispatch(notificationActions.addNotification({ message: t("groups.deleteError"), type: "error" }))
        }
    }

    return (
        <div className="max-w-2xl space-y-6">
            <form onSubmit={save} className="space-y-4 rounded-xl border border-border bg-card p-4 lg:p-5">
                <div className="space-y-1.5">
                    <label htmlFor="group-name" className="text-sm font-medium">{t("groups.name")}</label>
                    <Input id="group-name" value={title} onChange={(event) => setTitle(event.target.value)} />
                </div>
                <div className="space-y-1.5">
                    <label htmlFor="group-desc" className="text-sm font-medium">{t("groups.description")}</label>
                    <Textarea id="group-desc" value={description} onChange={(event) => setDescription(event.target.value)} className="min-h-28" />
                </div>
                <div className="flex justify-end gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={!dirty || saving}
                        onClick={() => {
                            setTitle(group.title)
                            setDescription(group.description ?? "")
                        }}
                    >
                        {t("v2.common.cancel")}
                    </Button>
                    <Button type="submit" disabled={!dirty || saving || !title.trim()}>
                        {saving && <Loader2 className="size-4 animate-spin" />}
                        {t("common.save")}
                    </Button>
                </div>
            </form>

            <section className="rounded-xl border border-destructive/30 p-4 lg:p-5">
                <h2 className="text-sm font-semibold">{t("v2.groups.dangerZone")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("v2.groups.dangerText")}</p>
                <Button variant="destructive" className="mt-3" onClick={remove}>
                    <Trash2 className="size-4" />
                    {t("v2.groups.deleteConfirm")}
                </Button>
            </section>
        </div>
    )
}
