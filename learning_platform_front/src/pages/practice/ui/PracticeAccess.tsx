import { useEffect, useState } from "react"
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
import { accessDirectory } from "@/entities/practice/access"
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

type Directory = Awaited<ReturnType<typeof accessDirectory>>
type Edit = { student: Access; field: "deadline" | "attempts" }

function Roster({ row, close }: { row: Practice; close: () => void }) {
    const { t, i18n } = useTranslation()
    const confirm = useConfirm()
    const [data, setData] = useState<Directory>()
    const [version, setVersion] = useState(0)
    const [failed, setFailed] = useState(false)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(false)
    const [adding, setAdding] = useState(false)
    const [query, setQuery] = useState("")
    const [groups, setGroups] = useState<number[]>([])
    const [onlyRecipients, setOnlyRecipients] = useState(false)
    const [selected, setSelected] = useState<number[]>([])
    const [edit, setEdit] = useState<Edit>()
    const [value, setValue] = useState("")
    useEffect(() => {
        const controller = new AbortController()
        accessDirectory(row.id, controller.signal)
            .then((result) => {
                if (controller.signal.aborted) return
                setData(result)
                setAdding(!result.access.length)
            })
            .catch(() => {
                if (!controller.signal.aborted) setFailed(true)
            })
        return () => controller.abort()
    }, [row.id, version])
    function switchMode(next: boolean) {
        setAdding(next)
        setQuery("")
        setSelected([])
        setGroups([])
        setOnlyRecipients(false)
        setEdit(undefined)
        setError(false)
    }
    function refresh() {
        switchMode(false)
        setData(undefined)
        setFailed(false)
        setVersion((v) => v + 1)
    }
    const names = new Map(data?.students.map((u) => [u.id, u.name + " " + u.surname]))
    const name = (id: number) => names.get(id) ?? t("access.unknown", { id })
    const granted = new Map(data?.access.map((a) => [a.student_id, a]))
    const members = data?.groups.filter((g) => groups.includes(g.id)).flatMap((g) => g.users ?? []) ?? []
    const inGroup = new Set(members.map((u) => u.id))
    const recipients = new Set([...selected, ...inGroup].filter((id) => !granted.has(id)))
    const ids = adding ? [...names.keys()] : [...granted.keys()]
    const filtered = ids
        .filter((id) => !onlyRecipients || recipients.has(id))
        .filter((id) => name(id).toLowerCase().includes(query.trim().toLowerCase()))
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
            <DialogContent className="max-h-[90dvh] flex flex-col gap-4 overflow-hidden sm:max-w-[620px]">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="truncate">
                        {edit ? name(edit.student.student_id) : row.title}
                    </DialogDescription>
                </DialogHeader>
                {failed ? (
                    <ErrorState onRetry={refresh} />
                ) : !data ? (
                    <ListSkeleton rows={3} />
                ) : edit ? (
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
                                    {data.groups
                                        .filter((g) => !groups.includes(g.id))
                                        .map((g) => (
                                            <option key={g.id} value={g.id} disabled={!g.users?.length}>
                                                {g.title} ({g.users?.length ?? 0})
                                            </option>
                                        ))}
                                </NativeSelect>
                                {groups.length > 0 && (
                                    <div className="flex max-h-24 shrink-0 flex-wrap gap-2 overflow-auto">
                                        {data.groups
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
                                        onCheckedChange={(v) => {
                                            setOnlyRecipients(!!v)
                                            setQuery("")
                                        }}
                                    />
                                    {t("exercise.recipients", { n: recipients.size })}
                                </label>
                            </>
                        )}
                        <div className="flex items-center gap-2">
                            <div className="relative min-w-0 flex-1">
                                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    className="pl-9"
                                    placeholder={t("access.find")}
                                    aria-label={t("access.find")}
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                            </div>
                            {!adding && (
                                <Button disabled={busy} onClick={() => switchMode(true)}>
                                    <UserRoundPlus />
                                    {t("access.add")}
                                </Button>
                            )}
                        </div>
                        <ul className="min-h-0 divide-y overflow-y-auto rounded-xl border">
                            {filtered.map((id) => {
                                const student = granted.get(id)
                                const checked =
                                    selected.includes(id) || (adding && (!!student || inGroup.has(id)))
                                const deadline = student?.access_end_time ?? row.end_time
                                return (
                                    <li
                                        key={id}
                                        className={cn(
                                            "flex items-center gap-2 px-3 py-3 sm:px-4",
                                            checked && !student && "bg-accent",
                                        )}
                                    >
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            <Checkbox
                                                id={"practice-student-" + id}
                                                checked={checked}
                                                disabled={busy || (adding && (!!student || inGroup.has(id)))}
                                                onCheckedChange={(v) =>
                                                    setSelected((prev) =>
                                                        v ? [...prev, id] : prev.filter((x) => x !== id),
                                                    )
                                                }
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
                                                {student && !adding && (
                                                    <Link
                                                        to={"?attempts=1&student=" + id}
                                                        aria-label={t("practice.attempts") + " · " + name(id)}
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
                                            ? (student || inGroup.has(id)) && (
                                                  <span className="max-w-[42%] break-words text-right text-xs text-muted-foreground">
                                                      {student
                                                          ? t("access.granted")
                                                          : data.groups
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
                                                          aria-label={t("access.deadline") + " · " + name(id)}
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
                                                              onClick={() => openEdit(student, "attempts")}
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
                                        title={t(query ? "practice.noResults" : "access.empty")}
                                    />
                                </li>
                            )}
                        </ul>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            {adding ? (
                                <>
                                    <Button
                                        variant="ghost"
                                        disabled={busy}
                                        onClick={() => (data.access.length ? switchMode(false) : close())}
                                    >
                                        <ChevronLeft />
                                        {t(data.access.length ? "access.title" : "practice.cancel")}
                                    </Button>
                                    <Button disabled={!recipients.size || busy} onClick={apply}>
                                        {t("access.grant")} ({recipients.size})
                                    </Button>
                                </>
                            ) : selected.length ? (
                                <>
                                    <Button variant="ghost" disabled={busy} onClick={() => setSelected([])}>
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
                                        {t("access.total", { n: granted.size })}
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
