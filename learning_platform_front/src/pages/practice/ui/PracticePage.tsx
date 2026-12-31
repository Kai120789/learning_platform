import { useTranslation } from "react-i18next"
import { useState, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
    ClipboardCheck,
    Files,
    Plus,
    Search,
    Trash2,
    ArrowUpRight,
    CalendarClock,
    List as Rows,
    LayoutGrid,
    ChevronRight,
} from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { useCanEdit } from "@/entities/user"
import {
    listPath,
    practiceApi,
    type PendingAttempt,
    type PracticeListData,
    type AttemptsPage,
} from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PendingAttempts } from "./TutorAttempts"
import { PracticeStatus } from "./PracticeStatus"
import { SegmentedControl } from "@/shared/ui/SegmentedControl"
import { cn } from "@/shared/lib/utils"
import { ListSkeleton } from "@/shared/ui/States"
import { Checkbox } from "@/shared/ui/Checkbox"
import { CardGridSkeleton, EmptyState, ErrorState } from "@/shared/ui/States"
import { useConfirm } from "@/shared/ui/confirmContext"
import { CreatePracticeDialog } from "./CreatePracticeDialog"
import { Pagination } from "@/shared/ui/Pagination"
import { libraryQuery, useLibrary } from "@/entities/practice/useLibrary"
import { PracticeSubject, SubjectSelect } from "./PracticeSubject"

export default function PracticePage() {
    const canEdit = useCanEdit()
    const { t } = useTranslation()
    const library = useLibrary()
    const { params, setParams } = library
    const template = canEdit && params.has("template")
    const pending = canEdit && !template && params.has("pending")
    const queue = usePractice<AttemptsPage<PendingAttempt>>(
        !canEdit || (pending && library.waiting)
            ? null
            : "/attempt/pending" + (pending ? libraryQuery(params, "queue") : "?page=1&limit=1"),
    )
    const active = pending ? "pending" : template ? "templates" : "practices"
    const tabs = (
        <SegmentedControl
            ariaLabel={t("practice.library")}
            value={active}
            options={[
                { value: "practices", label: t("practice.practices") },
                { value: "templates", label: t("practice.templates") },
                {
                    value: "pending",
                    label: t("tutorAttempts.pending") + (queue.data?.count ? " · " + queue.data.count : ""),
                },
            ]}
            onChange={(v) => {
                if (v === active) return
                const next = new URLSearchParams()
                if (v === "templates") next.set("template", "1")
                if (v === "pending") next.set("pending", "1")
                if (params.get("view") === "grid") next.set("view", "grid")
                setParams(next)
            }}
            className="max-w-full self-start overflow-x-auto md:self-auto max-sm:[&_button]:px-2 max-sm:[&_button]:text-xs"
        />
    )
    if (pending)
        return (
            <PageContainer>
                <PageHeader title={t("practice.practices")} description={t("tutorAttempts.intro")} />
                <PendingAttempts tabs={tabs} queue={queue} library={library} />
            </PageContainer>
        )
    return (
        <List
            key={canEdit ? active : "student"}
            canEdit={canEdit}
            template={template}
            tabs={tabs}
            library={library}
            reloadQueue={queue.reload}
        />
    )
}

function List({
    canEdit,
    template,
    tabs,
    library,
    reloadQueue,
}: {
    canEdit: boolean
    template: boolean
    tabs: ReactNode
    library: ReturnType<typeof useLibrary>
    reloadQueue: () => void
}) {
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const confirm = useConfirm()
    const { params, query, waiting, page, onPage, filter, clear } = library
    const status = !canEdit ? (params.get("status") ?? "") : ""
    const subject = params.get("subject") ?? ""
    const grid = params.get("view") === "grid"
    const filtered = !!(query || subject || status)
    const source = getRoutePractice() + (params.size ? "?" + params : "")
    const [selected, setSelected] = useState<number[]>([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [creating, setCreating] = useState(false)
    const path =
        (canEdit ? listPath(template) : "/student") + libraryQuery(params, canEdit ? "library" : "student")
    const { data, loading, failed, reload } = usePractice<PracticeListData>(waiting ? null : path)
    const list = data?.practices ?? data?.practice_templates ?? []
    const heading = t(template ? "practice.newTemplate" : "practice.new")
    const Icon = template ? Files : ClipboardCheck
    async function remove() {
        if (
            !(await confirm({
                title: t("practice.removeMany", { n: selected.length }),
                description: t("practice.removeNote"),
                confirmText: t("practice.delete"),
                tone: "danger",
            }))
        )
            return
        setBusy(true)
        setError(false)
        try {
            await practiceApi.removeMany(template, selected)
            setSelected([])
            reload()
            if (!template) reloadQueue()
        } catch {
            setError(true)
        } finally {
            setBusy(false)
        }
    }
    return (
        <PageContainer>
            <PageHeader
                title={t("practice.practices")}
                description={t(
                    template
                        ? "practice.templateIntro"
                        : canEdit
                          ? "practice.tutorIntro"
                          : "practice.studentIntro",
                )}
                actions={
                    canEdit && (
                        <Button onClick={() => setCreating(true)}>
                            <Plus />
                            {heading}
                        </Button>
                    )
                }
            />
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                {!canEdit && (
                    <SegmentedControl
                        ariaLabel={t("practice.library")}
                        value={status}
                        options={[
                            { value: "", label: t("attempt.all") },
                            { value: "todo", label: t("attempt.todo") },
                            { value: "sent", label: t("attempt.submitted") },
                        ]}
                        onChange={(v) => filter("status", v)}
                        className="self-start max-[360px]:[&_button]:px-2"
                    />
                )}
                {canEdit && tabs}
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {selected.length > 0 ? (
                        <div className="flex h-9 items-center gap-2" aria-live="polite">
                            <Button size="sm" variant="destructive" disabled={busy} onClick={remove}>
                                <Trash2 />
                                {t("practice.delete")} ({selected.length})
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                                {t("practice.cancel")}
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="relative min-w-0 flex-1 xl:w-56 xl:flex-auto">
                                <Search
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                                    aria-hidden
                                />
                                <Input
                                    type="search"
                                    autoComplete="off"
                                    name="q"
                                    className="h-9 pl-9 text-sm"
                                    placeholder={t(template ? "practice.templateSearch" : "practice.search")}
                                    aria-label={t(template ? "practice.templateSearch" : "practice.search")}
                                    value={query}
                                    onChange={(e) => filter("q", e.target.value)}
                                />
                            </div>
                            <div className="w-full max-sm:order-last sm:w-auto">
                                <SubjectSelect
                                    filter
                                    value={subject}
                                    onChange={(v) => filter("subject", v)}
                                />
                            </div>
                        </>
                    )}
                    <div
                        className="ml-auto flex shrink-0 rounded-lg bg-muted p-0.5"
                        role="group"
                        aria-label={t("practice.view")}
                    >
                        {(
                            [
                                ["list", Rows],
                                ["grid", LayoutGrid],
                            ] as const
                        ).map(([view, ViewIcon]) => {
                            const active = (view === "grid") === grid
                            const label = t("practice." + view)
                            return (
                                <Button
                                    key={view}
                                    variant="ghost"
                                    size="icon-sm"
                                    className={cn(
                                        "rounded-md text-muted-foreground",
                                        active && "bg-card text-foreground shadow-sm hover:bg-card",
                                    )}
                                    aria-label={label}
                                    title={label}
                                    aria-pressed={active}
                                    onClick={() => filter("view", view === "grid" ? view : "")}
                                >
                                    <ViewIcon />
                                </Button>
                            )
                        })}
                    </div>
                </div>
            </div>
            {error && (
                <p role="alert" className="text-destructive">
                    {t("practice.failure")}
                </p>
            )}
            {loading || waiting ? (
                grid ? (
                    <CardGridSkeleton count={4} />
                ) : (
                    <ListSkeleton />
                )
            ) : failed ? (
                <ErrorState onRetry={reload} />
            ) : !list.length ? (
                <EmptyState
                    icon={<Icon />}
                    title={t(
                        filtered
                            ? "practice.noResults"
                            : template
                              ? "practice.emptyTemplates"
                              : "practice.empty",
                    )}
                    action={
                        filtered ? (
                            <Button variant="outline" onClick={clear}>
                                {t("paging.clear")}
                            </Button>
                        ) : canEdit && !template ? (
                            <Link
                                className="text-sm font-medium text-accent-foreground hover:underline"
                                to={getRoutePractice(true)}
                            >
                                {t("practice.browseTemplates")}
                            </Link>
                        ) : undefined
                    }
                    description={
                        !filtered && canEdit
                            ? t(template ? "practice.templateHint" : "practice.emptyHint")
                            : undefined
                    }
                />
            ) : (
                <ul
                    className={cn(
                        grid ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3" : "divide-y rounded-xl border",
                    )}
                >
                    {list.map((row) => {
                        const student = "practice_id" in row
                        const studentCard = grid && student
                        const id = student ? row.practice_id : row.id
                        const end = student ? row.access_end_time : row.end_time
                        const selectedRow = selected.includes(id)
                        const LinkIcon = grid ? ArrowUpRight : ChevronRight
                        return (
                            <li
                                key={id}
                                className={cn(
                                    "group relative min-w-0 bg-card transition-colors focus-within:z-10",
                                    grid
                                        ? "rounded-xl border hover:border-input hover:shadow-soft"
                                        : "first:rounded-t-xl last:rounded-b-xl hover:bg-surface-2",
                                    selectedRow && "bg-accent hover:bg-accent",
                                    grid && selectedRow && "border-primary",
                                )}
                            >
                                {canEdit && (
                                    <Checkbox
                                        aria-label={t("practice.select", { title: row.title })}
                                        className={cn(
                                            "absolute z-10 size-4 cursor-pointer",
                                            grid
                                                ? "right-5 top-7"
                                                : "left-4 top-1/2 -translate-y-1/2 sm:left-5",
                                        )}
                                        checked={selectedRow}
                                        onCheckedChange={() =>
                                            setSelected((prev) =>
                                                prev.includes(id)
                                                    ? prev.filter((x) => x !== id)
                                                    : [...prev, id],
                                            )
                                        }
                                    />
                                )}
                                <Link
                                    to={getRoutePracticeDetail(id, template)}
                                    state={{ library: source, previewPath: canEdit ? undefined : path }}
                                    className={cn(
                                        "grid h-full min-w-0 items-center rounded-[inherit] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                        grid
                                            ? "grid-cols-[auto_1fr] gap-3 p-5"
                                            : "grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 px-4 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:px-5",
                                        grid &&
                                            (student
                                                ? "grid-rows-[auto_auto_1fr_auto]"
                                                : "grid-rows-[auto_1fr_auto] md:grid-rows-[3.25rem_1fr_auto]"),
                                        canEdit && !grid && "pl-11 sm:pl-14",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "size-10 shrink-0 place-items-center rounded-[10px] bg-accent text-accent-foreground",
                                            grid ? "grid" : "hidden sm:row-span-2 sm:grid",
                                            selectedRow && "bg-card",
                                        )}
                                    >
                                        <Icon className="size-[19px]" />
                                    </span>
                                    {studentCard && (
                                        <div className="justify-self-end">
                                            <PracticeStatus status={row.last_attempt_status} />
                                        </div>
                                    )}
                                    <div
                                        className={cn(
                                            "min-w-0 space-y-1.5",
                                            grid
                                                ? studentCard
                                                    ? "col-span-2 self-start"
                                                    : "pr-6"
                                                : "sm:col-start-2 sm:row-span-2",
                                        )}
                                    >
                                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                            <h2
                                                className={cn(
                                                    "min-w-0 font-display font-semibold leading-tight [overflow-wrap:anywhere] group-hover:text-accent-foreground",
                                                    grid ? "line-clamp-2 text-[17px]" : "text-[16px]",
                                                )}
                                            >
                                                {row.title}
                                            </h2>
                                            {!grid && <PracticeSubject id={row.subject_id} />}
                                        </div>
                                        {row.description && !grid && (
                                            <p className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere] sm:line-clamp-1">
                                                {row.description}
                                            </p>
                                        )}
                                    </div>
                                    {grid && (
                                        <div className="col-span-2 flex min-w-0 flex-col items-start gap-2 self-start">
                                            <PracticeSubject id={row.subject_id} />
                                            {row.description && (
                                                <p className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                                                    {row.description}
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    <div
                                        className={cn(
                                            "grid min-w-0 items-center gap-x-2 gap-y-1.5 text-[13px] text-muted-foreground",
                                            grid
                                                ? "col-span-2 -row-start-2 mt-1 grid-cols-[minmax(0,1fr)_auto] border-t pt-3"
                                                : "col-start-1 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:max-w-52 sm:justify-items-end",
                                        )}
                                    >
                                        {student && !grid && (
                                            <PracticeStatus status={row.last_attempt_status} />
                                        )}
                                        {template ? (
                                            <span className="text-accent-foreground">
                                                {t("practice.open")}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5">
                                                <CalendarClock className="size-4 shrink-0" />
                                                {end
                                                    ? t("practice.until") +
                                                      " " +
                                                      new Date(end).toLocaleString(i18n.language, {
                                                          day: "numeric",
                                                          month: "short",
                                                          year: "numeric",
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : t("practice.noDeadline")}
                                            </span>
                                        )}
                                        {grid && <LinkIcon className="size-4" />}
                                    </div>
                                    {!grid && (
                                        <LinkIcon className="col-start-2 row-start-1 row-span-3 size-4 text-muted-foreground group-hover:text-accent-foreground sm:col-start-4 sm:row-span-2" />
                                    )}
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}
            <Pagination page={page} count={data?.count} onPage={onPage} disabled={busy || loading} />
            {creating && (
                <CreatePracticeDialog
                    heading={heading}
                    close={() => setCreating(false)}
                    save={async (data) => {
                        const row = await practiceApi.create(template, data)
                        navigate(getRoutePracticeDetail(row.id, template), { state: { library: source } })
                    }}
                />
            )}
        </PageContainer>
    )
}
