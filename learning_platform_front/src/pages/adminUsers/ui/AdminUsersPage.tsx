import { useEffect, useState } from "react"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getUsersWithPagination, type GetUsersWithPaginationResponse } from "@/entities/user"
import { UserRoleEnum } from "@/shared/enums/user"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PersonAvatar, Tabs } from "@/shared/ui/ds"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"

const roles = [
    { id: UserRoleEnum.STUDENT, label: "Ученики" },
    { id: UserRoleEnum.TUTOR, label: "Репетиторы" },
    { id: UserRoleEnum.ADMIN, label: "Администраторы" },
]
const limit = 20

export default function AdminUsersPage() {
    const dispatch = useAppDispatch()
    const [role, setRole] = useState(UserRoleEnum.STUDENT)
    const [search, setSearch] = useState("")
    const [page, setPage] = useState(1)
    const [retry, setRetry] = useState(0)
    const [data, setData] = useState<GetUsersWithPaginationResponse | null>(null)
    const [failed, setFailed] = useState(false)
    useEffect(() => {
        let active = true
        const timer = setTimeout(async () => {
            setData(null)
            setFailed(false)
            try {
                const response = await dispatch(getUsersWithPagination({ search, role, page, limit })).unwrap()
                if (active) setData(response)
            } catch {
                if (active) setFailed(true)
            }
        }, 200)
        return () => { active = false; clearTimeout(timer) }
    }, [dispatch, search, role, page, retry])

    return (
        <PageContainer>
            <PageHeader title="Пользователи" />
            <Tabs items={roles} label="Роль" value={role} onChange={(value) => { setRole(value); setPage(1) }} />
            <Input className="max-w-sm" type="search" aria-label="Поиск пользователей" placeholder="Имя, фамилия или Telegram" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
            {failed ? <ErrorState onRetry={() => setRetry(value => value + 1)} /> : !data ? <ListSkeleton /> : !data.users?.length ? <EmptyState title="Пользователей не найдено" /> : (
                <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                    {data.users.map(user => (
                        <li key={user.id} className="flex items-center gap-3 px-5 py-3">
                            <PersonAvatar id={user.id} name={user.name} size="sm" />
                            <span>{user.surname} {user.name} {user.patronymic}</span>
                            {user.tg_username && <span className="ml-auto text-sm text-muted-foreground">@{user.tg_username.replace(/^@/, "")}</span>}
                        </li>
                    ))}
                </ul>
            )}
            {data && (page > 1 || data.count > limit) && <div className="flex items-center gap-3">
                <Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Назад</Button>
                <span>{page} / {Math.max(1, Math.ceil(data.count / limit))}</span>
                <Button variant="outline" disabled={page * limit >= data.count} onClick={() => setPage(page + 1)}>Далее</Button>
            </div>}
        </PageContainer>
    )
}
