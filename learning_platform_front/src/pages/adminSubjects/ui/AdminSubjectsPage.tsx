import { subjectLabel, subjectTitle, subjectType } from "@/entities/subject/lib/subjectLabel"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { Search } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getAllSubjects, getSubjects } from "@/entities/subject"
import { getAllGroups } from "@/entities/group"
import { Input } from "@/shared/ui/Input"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState, ErrorState, InlineLoader } from "@/shared/ui/States"
import { SubjectTag, subjectColor } from "@/shared/ui/ds"

/**
 * Subjects come from the backend (`GET /api/subject`, seeded by subjects migration 004) — there is no create endpoint.
 * Counters are computed from the groups the current user can see.
 */
export default function AdminSubjectsPage() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const error = useAppSelector(state => state.subject.error)
    const subjects = useAppSelector(getSubjects)
    const groups = useAppSelector(getAllGroups) ?? []
    const [query, setQuery] = useState("")
    const [selected, setSelected] = useState<number | null>(null)

    const search = query.trim().toLowerCase()
    const rows = (subjects ?? []).filter((subject) =>
        `${subjectLabel(subject)} ${subject.title} ${subject.code}`.toLowerCase().includes(search),
    )

    if (error && !subjects) return <ErrorState onRetry={() => dispatch(getAllSubjects())} />
    if (!subjects) return <InlineLoader className="min-h-[50vh]" />

    return (
        <PageContainer>
            <PageHeader
                title={t("interface.admin.subjects.subjects")}
                description={t("interface.admin.subjects.subjectsAndExams", { v1: subjects.length })}
            />
            <label className="relative block max-w-sm">
                <span className="sr-only">{t("interface.admin.subjects.searchSubjects")}</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("interface.admin.subjects.searchBySubjectOrExam")} className="pl-9" />
            </label>
            {rows.length === 0 ? <EmptyState compact title={t("interface.admin.subjects.noMatchesFound")} /> : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {rows.map((subject) => {
                        const subjectGroups = groups.filter((group) => group.subject.id === subject.id)
                        const tutors = new Set(subjectGroups.map((group) => group.tutorId)).size
                        const students = new Set(subjectGroups.flatMap((group) => (group.users ?? []).map((user) => user.id))).size
                        return (
                            <li key={subject.id}>
                                <button
                                    type="button"
                                    aria-pressed={selected === subject.id}
                                    onClick={() => setSelected(subject.id === selected ? null : subject.id)}
                                    className="relative flex w-full cursor-pointer flex-col gap-5 overflow-hidden rounded-xl border border-border bg-card p-5 text-left transition-[border-color,box-shadow] hover:border-input hover:shadow-soft aria-pressed:border-primary"
                                >
                                    <span className="absolute inset-x-0 top-0 h-1" style={{ background: subjectColor(subject.id) }} aria-hidden />
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-xl leading-tight font-semibold">{subjectTitle(subject.title)}</p>
                                            <p className="text-sm text-muted-foreground">{subjectType(subject.type)}</p>
                                        </div>
                                        <SubjectTag id={subject.id} title={subject.code} size="sm" />
                                    </div>
                                    <dl className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-sm">
                                        <div><dt className="text-xs text-muted-foreground">{t("interface.admin.subjects.groups")}</dt><dd className="num text-xl font-semibold">{subjectGroups.length}</dd></div>
                                        <div><dt className="text-xs text-muted-foreground">{t("interface.admin.subjects.tutors")}</dt><dd className="num text-xl font-semibold">{tutors}</dd></div>
                                        <div><dt className="text-xs text-muted-foreground">{t("interface.admin.subjects.students")}</dt><dd className="num text-xl font-semibold">{students}</dd></div>
                                    </dl>
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </PageContainer>
    )
}
