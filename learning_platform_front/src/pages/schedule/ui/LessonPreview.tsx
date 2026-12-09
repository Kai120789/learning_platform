import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { Pencil, X } from "lucide-react"
import { getRouteLesson } from "@/app/router/routePaths"
import {
    formatLessonDate,
    formatLessonTimeRange,
    LessonStatusBadge,
    type LessonData,
} from "@/entities/lesson"
import { LessonJoinActions, ParticipantsStack, type LessonInfo } from "@/features/lessonKit"
import { useDateLocale } from "@/shared/lib/dateLocale"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { cn } from "@/shared/lib/utils"

type LessonPreviewProps = {
    lesson: LessonData
    info: LessonInfo
    canEdit: boolean
    onEdit: (lesson: LessonData) => void
    onClose: () => void
}

export function LessonPreview({ lesson, info, canEdit, onEdit, onClose }: LessonPreviewProps) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const editable = canEdit && (lesson.status === "SCHEDULED" || lesson.status === "IN_PROCESS")

    return (
        <aside className="space-y-4 rounded-xl border border-border bg-card p-4" aria-label={t("v2.schedule.selectedLesson")}>
            <div className="flex items-start justify-between gap-2">
                <LessonStatusBadge lesson={lesson} />
                <button
                    type="button"
                    onClick={onClose}
                    className="-m-1 flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={t("v2.common.close")}
                >
                    <X className="size-4" />
                </button>
            </div>
            <div className="space-y-1">
                <h2 className="text-base font-semibold leading-snug">{info.title}</h2>
                <p className="text-sm text-muted-foreground first-letter:uppercase">
                    {formatLessonDate(lesson, locale)} · {formatLessonTimeRange(lesson)}
                </p>
            </div>
            <ParticipantsStack people={info.people} max={6} />
            <LessonJoinActions lesson={lesson} canEdit={canEdit} onEdit={onEdit} layout="stack" />
            <div className="flex flex-col gap-2 border-t border-border pt-3">
                <Link to={getRouteLesson(lesson.id)} className={cn(buttonVariants({ variant: "ghost" }), "justify-center text-primary")}>
                    {t("v2.lesson.openPage")} →
                </Link>
                {editable && (
                    <Button variant="ghost" className="justify-center" onClick={() => onEdit(lesson)}>
                        <Pencil className="size-4" />
                        {t("common.edit")}
                    </Button>
                )}
            </div>
        </aside>
    )
}
