import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Search, X } from "lucide-react"
import type { ShortUserInfo } from "@/entities/group"
import { useUsersPage } from "@/entities/user/api/useUsersPage"
import { fetchTutorStudents } from "@/entities/tutor/api/getTutorStudents"
import { UserRoleEnum } from "@/shared/enums/user"
import { Input } from "@/shared/ui/Input"
import { Button } from "@/shared/ui/button"
import { Pagination } from "@/shared/ui/Pagination"
import { CandidateUserRow } from "@/widgets/addUsersToGroupModal/ui/CandidateUserRow"

type Props = {
    placeholder: string
    selected: ShortUserInfo[]
    onChange: (users: ShortUserInfo[]) => void
    exclude?: number[]
    excludeTutorStudents?: boolean
    disabled?: boolean
}

// The global directory has no membership flag. Keep the IDs for this dialog
// so a search or change of page never re-fetches the tutor's roster.
async function existingStudents(signal: AbortSignal) {
    const ids = new Set<number>()
    for (let page = 1; ; page++) {
        const { students, count } = await fetchTutorStudents({ page, limit: 100 }, signal)
        for (const { student } of students ?? []) ids.add(student.id)
        if (!students?.length || page * 100 >= count) return ids
    }
}

export function StudentPicker({
    placeholder,
    selected,
    onChange,
    exclude,
    excludeTutorStudents,
    disabled,
}: Props) {
    const { t } = useTranslation()
    const [search, setSearch] = useState("")
    const [page, setPage] = useState(1)
    const [version, setVersion] = useState(0)
    const { data, loading, failed: usersFailed, retry } = useUsersPage(search, page, UserRoleEnum.STUDENT)
    const [membership, setMembership] = useState<{ version: number; ids?: Set<number> }>()
    useEffect(() => {
        if (!excludeTutorStudents) return
        const controller = new AbortController()
        existingStudents(controller.signal)
            .then((ids) => {
                if (!controller.signal.aborted) setMembership({ version, ids })
            })
            .catch(() => {
                if (!controller.signal.aborted) setMembership({ version })
            })
        return () => controller.abort()
    }, [excludeTutorStudents, version])
    const waiting = loading || (excludeTutorStudents && membership?.version !== version)
    const failed = usersFailed || (excludeTutorStudents && !membership?.ids)
    const candidates = data?.users?.filter(
        (user) => !exclude?.includes(user.id) && !membership?.ids?.has(user.id),
    )
    const toggle = (user: ShortUserInfo) => {
        if (disabled) return
        onChange(
            selected.some((item) => item.id === user.id)
                ? selected.filter((item) => item.id !== user.id)
                : [...selected, user],
        )
    }
    return (
        <>
            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    type="search"
                    autoFocus
                    aria-label={placeholder}
                    placeholder={placeholder}
                    className="pl-9"
                    value={search}
                    onChange={(event) => {
                        setSearch(event.target.value)
                        setPage(1)
                    }}
                />
            </div>
            {!!selected.length && (
                <div className="flex max-h-20 flex-wrap gap-1.5 overflow-auto">
                    {selected.map((user) => (
                        <Button
                            key={user.id}
                            type="button"
                            size="xs"
                            variant="secondary"
                            className="max-w-full"
                            disabled={disabled}
                            onClick={() => toggle(user)}
                        >
                            <span className="truncate">
                                {user.name} {user.surname}
                            </span>
                            <X />
                        </Button>
                    ))}
                </div>
            )}
            <div
                key={page + ":" + search}
                className="min-h-0 max-h-64 overflow-x-hidden overflow-y-auto"
                aria-busy={!!waiting}
            >
                {waiting ? (
                    <p className="py-5 text-center text-sm text-muted-foreground">{t("common.loading")}</p>
                ) : failed ? (
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            retry()
                            setVersion((v) => v + 1)
                        }}
                    >
                        {t("attempt.retry")}
                    </Button>
                ) : candidates?.length ? (
                    candidates.map((user) => (
                        <CandidateUserRow
                            key={user.id}
                            user={user}
                            isSelected={selected.some((item) => item.id === user.id)}
                            onToggle={() => toggle(user)}
                        />
                    ))
                ) : (
                    <p className="py-5 text-center text-sm text-muted-foreground">
                        {t(data?.count ? "paging.pageAdded" : "tutors.noStudentsFound")}
                    </p>
                )}
            </div>
            <Pagination
                compact
                page={page}
                count={failed ? undefined : data?.count}
                onPage={setPage}
                disabled={disabled}
            />
        </>
    )
}
