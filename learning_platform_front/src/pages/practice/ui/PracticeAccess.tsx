import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { format } from "date-fns"
import {
    CalendarClock,
    ChevronLeft,
    Plus,
    Search,
    UserRoundMinus,
    UserRoundPlus,
    Users,
    X,
} from "lucide-react"
import { practiceApi, type Access, type Practice } from "@/entities/practice/api"
import { useGrantedIDs, useRoster } from "@/entities/practice/access"
import { getAllGroups } from "@/entities/group"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import type { UserShortInfo } from "@/entities/user"
import { Pagination } from "@/shared/ui/Pagination"
import { PAGE_SIZE } from "@/shared/lib/usePageSearch"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Checkbox } from "@/shared/ui/Checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { useConfirm } from "@/shared/ui/confirmContext"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"

export function PracticeAccess({ row }: { row: Practice }) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    return (
        <>
            <Button onClick={() => setOpen(true)}>
                <Users />
                {t("access.title")}
            </Button>
            {open && <Roster row={row} close={() => setOpen(false)} />}
        </>
    )
}

type Edit = { student: Access; field: "deadline" | "attempts" }

function Roster({ row, close }: { row: Practice; close: () => void }) {
    const { t, i18n } = useTranslation()
    const confirm = useConfirm()
    const allGroups = useAppSelector(getAllGroups) ?? []
    const [page, setPage] = useState(1)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [adding, setAdding] = useState(false)
    const [query, setQuery] = useState("")
    const [groups, setGroups] = useState<number[]>([])
    const [onlyRecipients, setOnlyRecipients] = useState(false)
    const [selection, setSelection] = useState<UserShortInfo[]>([])
    const selected = selection.map((student) => student.id)
    const [edit, setEdit] = useState<Edit>()
    const [value, setValue] = useState("")
    const roster = useRoster(row.id, adding, page, query, onlyRecipients)
    const granted = useGrantedIDs(row.id, adding && groups.length > 0)
    const waiting = roster.loading || granted.loading
    const failed = roster.failed || granted.failed
    const rows = roster.data?.rows ?? []
    const members = allGroups.filter((g) => groups.includes(g.id)).flatMap((g) => g.users ?? [])
    const inGroup = new Set(members.map((user) => user.id))
    const people = new Map<number, UserShortInfo>()
    for (const user of members) people.set(user.id, { ...user, tg_username: user.tgUsername })
    for (const user of selection) people.set(user.id, user)
    for (const { student } of rows) people.set(student.id, student)
    function name(id: number) {
        const user = people.get(id)
        return user?.name ? [user.name, user.surname].filter(Boolean).join(" ") : t("access.unknown", { id })
    }
    const recipients = new Set([...selected, ...inGroup].filter((id) => !granted.ids?.has(id)))
    const selectedRows = onlyRecipients
        ? [...recipients].filter((id) =>
              (name(id) + " " + (people.get(id)?.tg_username ?? ""))
                  .toLowerCase()
                  .includes(query.trim().toLowerCase().replace(/^@/, "")),
          )
        : []
    const count = onlyRecipients ? selectedRows.length : roster.data?.count
    const filtered = onlyRecipients
        ? selectedRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
        : rows.map((item) => item.student.id)
    function switchMode(next: boolean) {
        setPage(1)
        setAdding(next)
        setQuery("")
        setSelection([])
        setGroups([])
        setOnlyRecipients(false)
        setEdit(undefined)
        setError(false)
    }
    function refresh() {
        if (adding) switchMode(false)
        setSelection([])
        setEdit(undefined)
        setError(false)
        roster.reload()
        granted.reload()
    }
    const max = row.practice_settings?.max_attempts
    function openEdit(student: Access, field: Edit["field"]) {
        setError(false)
        setEdit({ student, field })
        setValue(
            field === "attempts"
                ? "1"
                : student.access_end_time
                  ? format(new Date(student.access_end_time), "yyyy-MM-dd'T'HH:mm")
                  : "",
        )
    }
    async function apply() {
        if (busy) return
        if (
            !adding &&
            !edit &&
            !(await confirm({
                title: t("access.revokeTitle", { n: selected.length }),
                description: t("access.revokeHint"),
                confirmText: t("access.revoke"),
                tone: "danger",
            }))
        )
            return
        setBusy(true)
        setError(false)
        try {
            if (adding) await practiceApi.grant(row.id, [...recipients])
            else if (!edit) await practiceApi.revoke(row.id, selected)
            else if (edit.field === "deadline")
                await practiceApi.deadline(
                    row.id,
                    edit.student.student_id,
                    value ? new Date(value).toISOString() : null,
                )
            else await practiceApi.addAttempts(row.id, edit.student.student_id, Number(value))
            refresh()
        } catch {
            setError(true)
        } finally {
            setBusy(false)
        }
    }
    function date(s?: string | null) {
        return s
            ? new Date(s).toLocaleString(i18n.language, {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
              })
            : t("practice.noDeadline")
    }
    const title = edit ? t("access." + edit.field) : t(adding ? "access.assign" : "access.manage")
    return (
        <Dialog
            open
            onOpenChange={(v) => {
                if (!v && !busy) close()
            }}
        >
            <DialogContent className="flex max-h-[92dvh] flex-col gap-3 overflow-y-auto sm:max-w-[620px]">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="truncate">
                        {edit ? name(edit.student.student_id) : row.title}
                    </DialogDescription>
                </DialogHeader>
                {edit ? (
                    <form
                        className="space-y-4 overflow-y-auto p-1"
                        onSubmit={(e) => {
                            e.preventDefault()
                            void apply()
                        }}
                    >
                        {edit.field === "deadline" ? (
                            <>
                                <label className="block space-y-2">
                                    <span>{t("access.personal")}</span>
                                    <Input
                                        type="datetime-local"
                                        value={value}
                                        onChange={(e) => setValue(e.target.value)}
                                    />
                                </label>
                                <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                                    <span>
                                        {t("access.common")} · {date(row.end_time)}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="link"
                                        size="sm"
                                        disabled={!value}
                                        onClick={() => setValue("")}
                                    >
                                        {t("access.reset")}
                                    </Button>
                                </div>
                                <p className="text-sm text-muted-foreground">{t("access.deadlineHint")}</p>
                            </>
                        ) : (
                            <>
                                <label className="block space-y-2">
                                    <span>{t("access.howMany")}</span>
                                    <Input
                                        type="number"
                                        min={1}
                                        required
                                        value={value}
                                        onChange={(e) => setValue(e.target.value)}
                                    />
                                </label>
                                <p>
                                    {t("access.newLimit", {
                                        n:
                                            (max ?? 0) +
                                            edit.student.additional_attempts_count +
                                            (Number(value) || 0),
                                    })}
                                </p>
                            </>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setEdit(undefined)
                                    setError(false)
                                }}
                                disabled={busy}
                            >
                                {t("practice.cancel")}
                            </Button>
                            <Button type="submit" disabled={busy}>
                                {t("practice.save")}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <>
                        {adding && (
                            <>
                                <NativeSelect
                                    disabled={busy}
                                    aria-label={t("access.group")}
                                    value=""
                                    onChange={(e) => {
                                        if (e.target.value) setGroups([...groups, Number(e.target.value)])
                                    }}
                                >
                                    <option value="">{t("exercise.addGroup")}</option>
                                    {allGroups
                                        .filter((g) => !groups.includes(g.id))
                                        .map((g) => (
                                            <option key={g.id} value={g.id} disabled={!g.users?.length}>
                                                {g.title} ({g.users?.length ?? 0})
                                            </option>
                                        ))}
                                </NativeSelect>
                                {groups.length > 0 && (
                                    <div className="flex max-h-24 shrink-0 flex-wrap gap-2 overflow-auto">
                                        {allGroups
                                            .filter((g) => groups.includes(g.id))
                                            .map((g) => (
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    key={g.id}
                                                    disabled={busy}
                                                    onClick={() =>
                                                        setGroups(groups.filter((id) => id !== g.id))
                                                    }
                                                >
                                                    <span className="max-w-48 truncate">{g.title}</span>
                                                    <X />
                                                </Button>
                                            ))}
                                    </div>
                                )}
                                <label className="flex cursor-pointer items-center gap-2 text-sm">
                                    <Checkbox
                                        checked={onlyRecipients}
                                        disabled={granted.loading || granted.failed || busy}
                                        onCheckedChange={(v) => {
                                            setPage(1)
                                            setOnlyRecipients(!!v)
                                            setQuery("")
                                        }}
                                    />
                                    {granted.loading
                                        ? t("common.loading")
                                        : t("exercise.recipients", { n: recipients.size })}
                                </label>
                            </>
                        )}
                        <div className="flex items-center gap-2">
                            <div className="relative min-w-0 flex-1">
                                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-9"
                                    placeholder={t("paging.find")}
                                    aria-label={t("access.find")}
                                    type="search"
                                    value={query}
                                    onChange={(e) => {
                                        setPage(1)
                                        setQuery(e.target.value)
                                    }}
                                />
                            </div>
                            {!adding && (
                                <Button disabled={busy} onClick={() => switchMode(true)}>
                                    <UserRoundPlus />
                                    {t("access.add")}
                                </Button>
                            )}
                        </div>
                        {failed ? (
                            <ErrorState
                                onRetry={() => {
                                    if (roster.failed) roster.reload()
                                    if (granted.failed) granted.reload()
                                }}
                            />
                        ) : waiting ? (
                            <div className="min-h-0 overflow-hidden">
                                <ListSkeleton rows={3} />
                            </div>
                        ) : (
                            <ul
                                key={page + ":" + query + onlyRecipients}
                                className="min-h-0 divide-y overflow-y-auto rounded-xl border"
                            >
                                {filtered.map((id) => {
                                    const entry = rows.find((item) => item.student.id === id)
                                    const student = entry?.access
                                    const hasAccess = !!entry?.granted || !!granted.ids?.has(id)
                                    const checked =
                                        selected.includes(id) || (adding && (hasAccess || inGroup.has(id)))
                                    const deadline = student?.access_end_time ?? row.end_time
                                    return (
                                        <li
                                            key={id}
                                            className={cn(
                                                "flex items-center gap-2 px-3 py-3 sm:px-4",
                                                checked && !hasAccess && "bg-accent",
                                            )}
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-3">
                                                <Checkbox
                                                    id={"practice-student-" + id}
                                                    checked={checked}
                                                    disabled={
                                                        busy || (adding && (hasAccess || inGroup.has(id)))
                                                    }
                                                    onCheckedChange={(v) => {
                                                        const person = people.get(id)
                                                        if (!person) return
                                                        setSelection((prev) =>
                                                            v
                                                                ? [...prev, person]
                                                                : prev.filter((user) => user.id !== id),
                                                        )
                                                    }}
                                                />
                                                <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground sm:grid">
                                                    {name(id)
                                                        .split(" ")
                                                        .slice(0, 2)
                                                        .map((s) => s[0])
                                                        .join("")}
                                                </span>
                                                <div className="min-w-0">
                                                    <label
                                                        htmlFor={"practice-student-" + id}
                                                        className="block cursor-pointer break-words font-medium"
                                                    >
                                                        {name(id)}
                                                    </label>
                                                    {adding && people.get(id)?.tg_username && (
                                                        <p className="truncate text-xs text-muted-foreground">
                                                            @{people.get(id)?.tg_username?.replace(/^@/, "")}
                                                        </p>
                                                    )}
                                                    {student && !adding && (
                                                        <Link
                                                            state={{ student: people.get(id) }}
                                                            to={"?attempts=1&student=" + id}
                                                            aria-label={
                                                                t("practice.attempts") + " · " + name(id)
                                                            }
                                                            className="block w-fit text-xs text-accent-foreground hover:underline"
                                                        >
                                                            {t("practice.attempts")} ·{" "}
                                                            {student.used_attempts_count} /{" "}
                                                            {max == null
                                                                ? "∞"
                                                                : max + student.additional_attempts_count}
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                            {adding
                                                ? (hasAccess || inGroup.has(id)) && (
                                                      <span className="max-w-[42%] break-words text-right text-xs text-muted-foreground">
                                                          {hasAccess
                                                              ? t("access.granted")
                                                              : allGroups
                                                                    .filter(
                                                                        (g) =>
                                                                            groups.includes(g.id) &&
                                                                            g.users?.some((u) => u.id === id),
                                                                    )
                                                                    .map((g) => g.title)
                                                                    .join(", ")}
                                                      </span>
                                                  )
                                                : student && (
                                                      <div className="flex flex-wrap items-center justify-end gap-1 max-sm:max-w-[46%]">
                                                          <Button
                                                              size="sm"
                                                              variant="ghost"
                                                              className={cn(
                                                                  "h-auto whitespace-normal px-1.5 py-1 text-xs",
                                                                  student.access_end_time
                                                                      ? "text-accent-foreground"
                                                                      : "text-muted-foreground",
                                                              )}
                                                              title={t("access.deadline")}
                                                              aria-label={
                                                                  t("access.deadline") + " · " + name(id)
                                                              }
                                                              disabled={busy}
                                                              onClick={() => openEdit(student, "deadline")}
                                                          >
                                                              <CalendarClock />
                                                              {date(deadline)}
                                                          </Button>
                                                          {max != null && (
                                                              <Button
                                                                  variant="outline"
                                                                  size="sm"
                                                                  title={t("access.attempts")}
                                                                  aria-label={
                                                                      t("access.attempts") + " · " + name(id)
                                                                  }
                                                                  disabled={busy}
                                                                  onClick={() =>
                                                                      openEdit(student, "attempts")
                                                                  }
                                                              >
                                                                  <Plus />
                                                                  {t("access.attempt")}
                                                              </Button>
                                                          )}
                                                      </div>
                                                  )}
                                        </li>
                                    )
                                })}
                                {!filtered.length && (
                                    <li>
                                        <EmptyState
                                            compact
                                            title={t(
                                                query || onlyRecipients
                                                    ? "practice.noResults"
                                                    : "access.empty",
                                            )}
                                        />
                                    </li>
                                )}
                            </ul>
                        )}
                        <Pagination
                            compact
                            page={page}
                            count={waiting || failed ? undefined : count}
                            onPage={setPage}
                            disabled={busy}
                        />
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 max-[380px]:grid max-[380px]:grid-cols-1">
                            {adding ? (
                                <>
                                    <Button variant="ghost" disabled={busy} onClick={() => switchMode(false)}>
                                        <ChevronLeft />
                                        {t("paging.assigned")}
                                    </Button>
                                    <Button
                                        disabled={
                                            !recipients.size || busy || granted.failed || granted.loading
                                        }
                                        onClick={apply}
                                    >
                                        {t("access.grant")} (
                                        {granted.loading || granted.failed ? "…" : recipients.size})
                                    </Button>
                                </>
                            ) : selected.length ? (
                                <>
                                    <Button variant="ghost" disabled={busy} onClick={() => setSelection([])}>
                                        <X />
                                        {t("access.selected", { n: selected.length })}
                                    </Button>
                                    <Button variant="destructive" disabled={busy} onClick={apply}>
                                        <UserRoundMinus />
                                        {t("access.revoke")}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <span className="text-muted-foreground">
                                        {count != null && t("access.total", { n: count })}
                                    </span>
                                    <Button variant="outline" onClick={close}>
                                        {t("access.done")}
                                    </Button>
                                </>
                            )}
                        </div>
                    </>
                )}
                {error && (
                    <p role="alert" className="text-destructive">
                        {t("practice.failure")}
                    </p>
                )}
            </DialogContent>
        </Dialog>
    )
}
