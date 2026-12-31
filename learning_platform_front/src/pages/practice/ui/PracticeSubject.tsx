import { useTranslation } from "react-i18next"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getSubjects } from "@/entities/subject"
import { subjectLabel, subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { SubjectTag } from "@/shared/ui/ds"
import { NativeSelect } from "@/shared/ui/NativeSelect"

export function PracticeSubject({ id }: { id?: number | null }) {
    const subjects = useAppSelector(getSubjects)
    const subject = subjects?.find((item) => item.id === id)
    if (!subject) return null
    return (
        <span className="inline-flex min-w-0 max-w-full" title={subjectLabel(subject)}>
            <SubjectTag id={id} title={subjectTitle(subject.title)} size="sm" className="max-w-full" />
        </span>
    )
}

export function SubjectSelect({
    value,
    onChange,
    filter,
    disabled,
}: {
    value: string
    onChange: (value: string) => void
    filter?: boolean
    disabled?: boolean
}) {
    const { t } = useTranslation()
    const subjects = useAppSelector(getSubjects)
    const loading = useAppSelector((state) => state.subject.isLoading)
    return (
        <NativeSelect
            name="subject_id"
            aria-label={t("paging.subject")}
            containerClassName={filter ? "w-full sm:w-44" : undefined}
            className={filter ? "h-9 text-sm" : "font-normal"}
            disabled={disabled || loading || (!value && !subjects?.length)}
            value={value}
            onChange={(event) => onChange(event.target.value)}
        >
            <option value="">
                {t(
                    loading
                        ? "common.loading"
                        : !subjects
                          ? "paging.unavailable"
                          : filter
                            ? "paging.allSubjects"
                            : "paging.noSubject",
                )}
            </option>
            {value && !subjects?.some((s) => String(s.id) === value) && (
                <option value={value}>
                    {t("paging.subject")} #{value}
                </option>
            )}
            {subjects?.map((subject) => (
                <option key={subject.id} value={subject.id}>
                    {subjectLabel(subject)}
                </option>
            ))}
        </NativeSelect>
    )
}
