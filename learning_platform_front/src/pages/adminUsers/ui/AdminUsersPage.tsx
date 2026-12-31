import { translate } from "@/shared/lib/translate"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { useUsersPage } from "@/entities/user/api/useUsersPage"
import { UserRoleEnum } from "@/shared/enums/user"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PersonAvatar, Tabs } from "@/shared/ui/ds"
import { Pagination } from "@/shared/ui/Pagination"
import { Input } from "@/shared/ui/Input"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"

const roles = [
    { id: UserRoleEnum.STUDENT, get label() { return translate("interface.admin.users.students") } },
    { id: UserRoleEnum.TUTOR, get label() { return translate("interface.admin.users.tutors") } },
    { id: UserRoleEnum.ADMIN, get label() { return translate("interface.admin.users.administrators") } },
]

export default function AdminUsersPage() {
    const { t } = useTranslation()
    const [role, setRole] = useState(UserRoleEnum.STUDENT)
    const [search, setSearch] = useState("")
    const [page, setPage] = useState(1)
    const { data, failed, retry } = useUsersPage(search, page, role)

    return (
        <PageContainer>
            <PageHeader title={t("interface.admin.users.users")} />
            <Tabs items={roles} label={t("interface.admin.users.role")} value={role} onChange={(value) => { setRole(value); setPage(1) }} />
            <Input className="max-w-sm" type="search" aria-label={t("interface.admin.users.searchUsers")} placeholder={t("interface.admin.users.nameSurnameOrTelegram")} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />
            {failed ? <ErrorState onRetry={retry} /> : !data ? <ListSkeleton /> : !data.users?.length ? <EmptyState title={t("interface.admin.users.noUsersFound")} /> : (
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
            <Pagination page={page} count={data?.count} onPage={setPage} />
        </PageContainer>
    )
}
