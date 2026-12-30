import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import {
    Ellipsis,
    ListOrdered,
    LockKeyhole,
    RotateCcw,
    CalendarDays,
    CalendarCheck,
    Repeat2,
    Timer,
    Eye,
    ArrowDown,
    ArrowUp,
    Copy,
    Files,
    Paperclip,
    Pencil,
    Plus,
    Trash2,
    ClipboardList,
} from "lucide-react"
import { getRoutePractice, getRoutePracticeDetail } from "@/app/router/routePaths"
import { useCanEdit } from "@/entities/user"
import {
    detailPath,
    mediaIDs,
    practiceApi,
    type Access,
    type Item,
    type Practice,
} from "@/entities/practice/api"
import { usePractice } from "@/entities/practice/usePractice"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"
import { useConfirm } from "@/shared/ui/confirmContext"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PracticeAccess } from "./PracticeAccess"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { cn } from "@/shared/lib/utils"
import { QuestionIcon } from "./QuestionType"
import { QuestionNumber } from "./QuestionNumber"
import { QuestionView } from "./QuestionView"
import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/shared/ui/DropdownMenu"
import { StudentPractice } from "./StudentPractice"
import { CreatePracticeDialog } from "./CreatePracticeDialog"
import { PracticeOptions } from "./PracticeOptions"
import { ItemEditor } from "./ItemEditor"

export default function PracticeDetailPage() {
    const id = Number(useParams().practiceId)
    const [params] = useSearchParams()
    const template = params.has("template")
    const canEdit = useCanEdit()
    return (
        <PageContainer>
            {canEdit ? (
                <Editor key={detailPath(template, id)} id={id} template={template} />
            ) : (
                <StudentPractice key={id} id={id} />
            )}
        </PageContainer>
    )
}

function Editor({ id, template }: { id: number; template: boolean }) {
    const { t, i18n } = useTranslation()
    const navigate = useNavigate()
    const confirm = useConfirm()
    const path = detailPath(template, id)
    const { data: row, loading, failed, reload } = usePractice<Practice>(path)
    const students = usePractice<Access[] | null>(template ? null : path + "/students")
    const started = students.data?.some((student) => student.used_attempts_count > 0) ?? false
    const checkAttempts = students.reload
    const [dialog, setDialog] = useState<"title" | "new" | Item | null>(null)
    const [reset, setReset] = useState(0)
    const [preview, setPreview] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    useEffect(() => {
        if (template || started) return
        window.addEventListener("focus", checkAttempts)
        return () => window.removeEventListener("focus", checkAttempts)
    }, [checkAttempts, template, started])
    const movedId = useRef<number | null>(null)
    const jump = useRef<number | null>(null)
    useEffect(() => {
        if (movedId.current === null) return
        const id = movedId.current
        const card = document.getElementById("question-" + id)
        movedId.current = null
        if (!card) return
        jump.current = null
        const top = card.getBoundingClientRect().top
        if (top < parseFloat(getComputedStyle(card).scrollMarginTop) || top + 80 > window.innerHeight) {
            jump.current = id
            card.scrollIntoView({ block: "start" })
        }
    }, [row])
    const back = (
        <Link className="text-sm text-accent-foreground" to={getRoutePractice(template)}>
            {t("practice.back")}
        </Link>
    )
    if ((!row && loading) || (students.loading && students.data === undefined && !dialog)) return <ListSkeleton />
    if (failed || !row)
        return (
            <>
                {back}
                <ErrorState onRetry={reload} />
            </>
        )
    const items = (template ? row.practice_template_items : row.practice_items) ?? []
    const settings = row.practice_settings
    const total = items.reduce((sum, item) => sum + (item.max_score ?? 0), 0)
    const outline = items.length >= 4
    const locked = busy || loading
    async function run(action: () => Promise<unknown>, refresh = true) {
        if (locked) return
        setBusy(true)
        setError(false)
        try {
            await action()
            if (refresh) reload()
        } catch {
            setError(true)
            checkAttempts()
        } finally {
            setBusy(false)
        }
    }
    async function remove(item?: Item) {
        if (
            !(await confirm({
                title: t(item ? "practice.removeItem" : "practice.removeRow"),
                description: item ? String(item.content.text ?? "") : row?.title,
                confirmText: t("practice.delete"),
                tone: "danger",
            }))
        )
            return
        await run(async () => {
            await practiceApi.remove(item ? path + "/item/" + item.id : path)
            if (!item) navigate(getRoutePractice(template), { replace: true })
        }, Boolean(item))
    }
    function copy(convert = false) {
        return run(async () => {
            const copy = await practiceApi.copy(
                path,
                !convert ? "duplicate" : template ? "create-practice" : "save-as-template",
            )
            navigate(getRoutePracticeDetail(copy.id, convert ? !template : template))
        }, false)
    }
    function move(i: number, to: number) {
        if (locked || started || i === to || to < 0 || to >= items.length) return
        const ids = items.map((x) => x.id)
        const [moved] = ids.splice(i, 1)
        ids.splice(to, 0, moved)
        return run(async () => {
            await practiceApi.reorder(path, template, ids)
            movedId.current = moved
        })
    }
    return (
        <>
            <PageHeader
                title={<span className="break-words">{row.title}</span>}
                documentTitle={row.title}
                description={
                    row.description && (
                        <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{row.description}</span>
                    )
                }
                breadcrumbs={[
                    {
                        label: t(template ? "practice.templates" : "practice.practices"),
                        to: getRoutePractice(template),
                    },
                    { label: row.title },
                ]}
                actions={
                    <>
                        {!template && !preview && <PracticeAccess row={row} />}
                        {template && !preview && (
                            <Button
                                className="max-sm:px-3"
                                variant="outline"
                                disabled={locked}
                                onClick={() => copy(true)}
                            >
                                <Files />
                                {t("practice.use")}
                            </Button>
                        )}
                        <Button
                            variant={preview ? "default" : "outline"}
                            aria-pressed={preview}
                            className={!preview ? "max-sm:w-9 max-sm:px-0" : undefined}
                            title={t(preview ? "practice.toEditor" : "practice.previewShort")}
                            onClick={() => setPreview(!preview)}
                        >
                            {preview ? <Pencil /> : <Eye />}
                            <span className={!preview ? "max-sm:sr-only" : undefined}>
                                {t(preview ? "practice.toEditor" : "practice.previewShort")}
                            </span>
                        </Button>
                        {!preview && (
                            <More disabled={locked}>
                                <DropdownMenuItem onClick={() => setDialog("title")}>
                                    <Pencil />
                                    {t("practice.edit")}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => copy()}>
                                    <Copy />
                                    {t("practice.copy")}
                                </DropdownMenuItem>
                                {!template && (
                                    <DropdownMenuItem onClick={() => copy(true)}>
                                        <Files />
                                        {t("practice.convert")}
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onClick={() => remove()}>
                                    <Trash2 />
                                    {t("practice.delete")}
                                </DropdownMenuItem>
                            </More>
                        )}
                    </>
                }
            />
            {!preview && !template && settings && (
                <div className="grid items-center gap-4 rounded-xl border bg-surface-2 p-4 sm:px-5 xl:grid-cols-[1fr_auto]">
                    <div className="grid grid-cols-2 items-start gap-4 text-sm sm:grid-cols-[1.3fr_1.3fr_0.9fr_0.9fr]">
                        {(
                            [
                                [
                                    CalendarDays,
                                    t("practice.start"),
                                    row.start_time
                                        ? new Date(row.start_time).toLocaleString(i18n.language, {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric",
                                              hour: "2-digit",
                                              minute: "2-digit",
                                          })
                                        : "—",
                                ],
                                [
                                    CalendarCheck,
                                    t("practice.end"),
                                    row.end_time
                                        ? new Date(row.end_time).toLocaleString(i18n.language, {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric",
                                              hour: "2-digit",
                                              minute: "2-digit",
                                          })
                                        : t("practice.noDeadline"),
                                ],
                                [Repeat2, t("practice.attempts"), settings.max_attempts ?? t("practice.noLimit")],
                                [
                                    Timer,
                                    t("practice.timer"),
                                    settings.attempt_duration_min
                                        ? settings.attempt_duration_min + " " + t("practice.min")
                                        : t("practice.noLimit"),
                                ],
                            ] as const
                        ).map(([Icon, label, value]) => (
                            <div key={label}>
                                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Icon className="size-3.5" aria-hidden />
                                    {label}
                                </p>
                                <p className="mt-1.5 font-medium num">{value}</p>
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2 xl:flex">
                        <PracticeOptions row={row} reload={reload} />
                    </div>
                </div>
            )}
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {t("practice.failure")}
                </p>
            )}

            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                        {t(preview ? "practice.preview" : "practice.items")}
                        <span className="num rounded-md bg-muted px-2 py-0.5 text-sm font-medium text-muted-foreground">
                            {items.length}
                        </span>
                        {total > 0 && (
                            <span className="num hidden border-l pl-3 ml-1 text-sm font-normal text-muted-foreground sm:inline">
                                {t("practice.points", { count: total })}
                            </span>
                        )}
                    </h2>
                    {preview && (
                        <Button variant="ghost" size="sm" onClick={() => setReset((n) => n + 1)}>
                            <RotateCcw />
                            {t("practice.reset")}
                        </Button>
                    )}
                    {!preview && !started && (
                        <Button disabled={locked} onClick={() => setDialog("new")}>
                            <Plus />
                            {t("practice.newItem")}
                        </Button>
                    )}
                </div>
                {!preview && started && (
                    <div
                        className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
                        role="status"
                    >
                        <LockKeyhole className="size-4" aria-hidden />
                        <span className="min-w-48 flex-1">{t("practice.itemsLocked")}</span>
                        <Button variant="outline" size="sm" disabled={locked} onClick={() => copy()}>
                            <Copy />
                            {t("practice.copy")}
                        </Button>
                    </div>
                )}
                {!items.length ? (
                    <EmptyState
                        icon={<ClipboardList />}
                        title={t("practice.emptyItems")}
                        description={t("practice.addHint")}
                    />
                ) : (
                    <div
                        className={cn(
                            "min-w-0",
                            outline &&
                                "grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_266px] xl:gap-6",
                        )}
                    >
                        {outline && <Outline items={items} jump={jump} key={"outline-" + preview + reset} />}
                        <ol className="min-w-0 space-y-4" key={String(preview) + reset}>
                            {items.map((item, i) => (
                                <li
                                    id={"question-" + item.id}
                                    tabIndex={-1}
                                    aria-label={i + 1 + ". " + t("practice." + item.type)}
                                    className="min-w-0 scroll-mt-32 lg:scroll-mt-16 xl:scroll-mt-6 rounded-xl border bg-card p-4 outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring sm:p-5"
                                    key={item.id}
                                >
                                    <div className="mb-4 flex min-h-8 items-center gap-2 sm:gap-3">
                                        <QuestionNumber
                                            index={i}
                                            total={items.length}
                                            preview={preview || started}
                                            disabled={locked}
                                            onMove={(to) => move(i, to)}
                                        />
                                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                                            <h3 className="flex items-center gap-2 text-sm font-semibold [overflow-wrap:anywhere]">
                                                {item.type === "THEORY" && (
                                                    <QuestionIcon kind={item.type} className="text-muted-foreground" />
                                                )}
                                                {t("practice." + item.type)}
                                            </h3>
                                            {item.max_score != null && (
                                                <span className="num text-[13px] text-muted-foreground">
                                                    {t("practice.points", { count: item.max_score })}
                                                </span>
                                            )}
                                        </div>
                                        {!preview && !started && (
                                            <div className="flex shrink-0 items-center">
                                                <Button
                                                    size="icon-sm"
                                                    variant="ghost"
                                                    disabled={locked || i === 0}
                                                    aria-label={t("practice.up")}
                                                    title={t("practice.up")}
                                                    className="w-7 [@media(pointer:coarse)]:w-8"
                                                    onClick={() => move(i, i - 1)}
                                                >
                                                    <ArrowUp className="translate-x-px" />
                                                </Button>
                                                <Button
                                                    size="icon-sm"
                                                    variant="ghost"
                                                    disabled={locked || i === items.length - 1}
                                                    aria-label={t("practice.down")}
                                                    title={t("practice.down")}
                                                    className="mr-1 w-7 [@media(pointer:coarse)]:w-8"
                                                    onClick={() => move(i, i + 1)}
                                                >
                                                    <ArrowDown className="-translate-x-px" />
                                                </Button>
                                                <More disabled={locked} compact>
                                                    <DropdownMenuItem onClick={() => setDialog(item)}>
                                                        <Pencil />
                                                        {t("practice.edit")}
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem
                                                        onClick={() =>
                                                            run(() => practiceApi.duplicateItem(path, item.id))
                                                        }
                                                    >
                                                        <Copy />
                                                        {t("practice.copy")}
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        variant="destructive"
                                                        onClick={() => remove(item)}
                                                    >
                                                        <Trash2 />
                                                        {t("practice.delete")}
                                                    </DropdownMenuItem>
                                                </More>
                                            </div>
                                        )}
                                    </div>
                                    <QuestionView kind={item.type} content={item.content} preview={preview} />
                                    <div className="mt-3 flex flex-wrap gap-3 text-sm empty:hidden">
                                        {mediaIDs(item).map((id, i) => (
                                            <a
                                                key={id}
                                                href={getMediaObjectUrl(id) ?? undefined}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1.5 text-accent-foreground hover:underline"
                                            >
                                                <Paperclip className="size-4" />
                                                {t("practice.file")} {i + 1}
                                            </a>
                                        ))}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                )}
            </div>
            {dialog === "title" ? (
                <CreatePracticeDialog
                    heading={t("practice.edit")}
                    initial={row}
                    close={() => setDialog(null)}
                    save={async (data) => {
                        await practiceApi.update(path, data)
                        reload()
                    }}
                />
            ) : (
                dialog && (
                    <ItemEditor
                        path={path}
                        started={started}
                        checkAttempts={checkAttempts}
                        item={dialog === "new" ? undefined : dialog}
                        close={() => setDialog(null)}
                        reload={reload}
                    />
                )
            )}
        </>
    )
}

function More({
    disabled,
    compact,
    children,
}: {
    disabled: boolean
    compact?: boolean
    children: React.ReactNode
}) {
    const { t } = useTranslation()
    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                disabled={disabled}
                aria-label={t("practice.more")}
                render={<Button size={compact ? "icon-sm" : "icon"} variant={compact ? "ghost" : "outline"} />}
            >
                <Ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-60 [&_[role=menuitem]]:gap-2 [&_[role=menuitem]]:px-2 [&_[role=menuitem]]:py-2"
            >
                {children}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

function Outline({ items, jump }: { items: Item[]; jump: React.RefObject<number | null> }) {
    const { t } = useTranslation()

    const [active, setActive] = useState(items[0]?.id)
    const links = useRef<HTMLOListElement>(null)

    useEffect(() => {
        const list = links.current
        const current = list?.querySelector<HTMLElement>('[aria-current="location"]')
        if (!list || !current) return
        const bounds = list.getBoundingClientRect()
        const item = current.getBoundingClientRect()
        if (item.left < bounds.left || item.right > bounds.right)
            list.scrollLeft += item.left - bounds.left - (bounds.width - item.width) / 2
        if (item.top < bounds.top || item.bottom > bounds.bottom)
            list.scrollTop += item.top - bounds.top - (bounds.height - item.height) / 2
    }, [active, items])
    useEffect(() => {
        const cards = items.map((item) => document.getElementById("question-" + item.id)!)
        let frame = 0

        function update() {
            frame = 0
            const top = parseFloat(getComputedStyle(cards[0]).scrollMarginTop)
            const height = window.innerHeight
            const available = Math.max(1, height - top)
            const maxScroll = document.documentElement.scrollHeight - height
            const scroll = Math.max(0, Math.min(window.scrollY, maxScroll))
            const remaining = maxScroll - scroll

            // Follow the upper third, reaching the first and last cards at the page edges.
            const range = Math.min(available, maxScroll / 2)
            const progress = range > 0 ? Math.min(scroll / range, Math.max(1 / 3, 1 - remaining / range)) : 0
            let line = top + available * progress

            // After a jump, start inside the chosen card and ease back to the normal
            // reading line as the user scrolls. Short cards can share the same end position.
            const targetId = jump.current
            const target = targetId === null ? null : document.getElementById("question-" + targetId)
            if (target && targetId !== null) {
                const rect = target.getBoundingClientRect()
                const destination = Math.min(scroll + rect.top - top, maxScroll)
                const distance = scroll - destination
                if (Math.abs(distance) <= 1) {
                    setActive(targetId)
                    return
                }
                const start = rect.top + distance + Math.min(rect.height / 2, available / 3)
                const shift =
                    distance < 0
                        ? -distance / 2
                        : ((height - start) * distance) / Math.min(available, maxScroll - destination)
                if (start + shift < line) line = start + shift
                else jump.current = null
            }

            // Card tops are ordered, so only a few bounds need measuring per frame.
            let low = 0
            let high = cards.length
            while (low + 1 < high) {
                const mid = Math.floor((low + high) / 2)
                if (cards[mid].getBoundingClientRect().top <= line) low = mid
                else high = mid
            }
            setActive(items[low].id)
        }

        function scheduleUpdate() {
            if (!frame) frame = requestAnimationFrame(update)
        }

        const observer = new ResizeObserver(scheduleUpdate)
        cards.forEach((card) => observer.observe(card))
        observer.observe(document.body)
        window.addEventListener("scroll", scheduleUpdate, { passive: true })
        window.addEventListener("resize", scheduleUpdate)
        scheduleUpdate()
        return () => {
            observer.disconnect()
            window.removeEventListener("scroll", scheduleUpdate)
            window.removeEventListener("resize", scheduleUpdate)
            cancelAnimationFrame(frame)
        }
    }, [items, jump])
    return (
        <nav
            aria-label={t("practice.outline")}
            className="sticky top-16 z-10 min-w-0 bg-card py-1 lg:top-0 xl:top-6 xl:col-start-2 xl:row-start-1 xl:py-0"
        >
            <h3 className="mb-3 hidden items-center gap-2 px-2 text-sm font-semibold xl:flex">
                <ListOrdered className="size-4 text-muted-foreground" aria-hidden />
                {t("practice.outline")}
            </h3>
            <ol
                ref={links}
                className="flex gap-1.5 overflow-x-auto p-0.5 xl:max-h-[calc(100dvh-6rem)] xl:flex-col xl:gap-0.5 xl:overflow-y-auto"
            >
                {items.map((item, index) => (
                    <li className="shrink-0" key={item.id}>
                        <a
                            href={"#question-" + item.id}
                            title={String(item.content.text ?? "")}
                            aria-current={active === item.id ? "location" : undefined}
                            aria-label={index + 1 + ". " + t("practice." + item.type)}
                            onClick={(event) => {
                                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                                jump.current = item.id
                                setActive(item.id)
                            }}
                            className={cn(
                                "flex min-h-9 w-9 items-center justify-center gap-2 rounded-lg border px-2 py-2 text-[13px] text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring xl:w-full xl:justify-start xl:border-transparent",
                                active === item.id &&
                                    "border-primary/30 bg-accent font-medium text-accent-foreground hover:bg-accent",
                                item.type === "THEORY" &&
                                    "max-xl:border-dashed max-xl:border-primary/60 max-xl:text-accent-foreground",
                            )}
                        >
                            <span className="num shrink-0 text-center xl:w-5">{index + 1}</span>
                            <QuestionIcon kind={item.type} className="hidden xl:block" />
                            <span className="hidden xl:inline">{t("practice." + item.type)}</span>
                        </a>
                    </li>
                ))}
            </ol>
        </nav>
    )
}
