import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { Pencil } from "lucide-react"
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
import { DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { cn } from "@/shared/lib/utils"

type LessonPreviewProps = {
    lesson: LessonData
    info: LessonInfo
    canEdit: boolean
    onEdit: (lesson: LessonData) => void
}

export function LessonPreview({ lesson, info, canEdit, onEdit }: LessonPreviewProps) {
    const { t } = useTranslation()
    const locale = useDateLocale()
    const editable = canEdit && (lesson.status === "SCHEDULED" || lesson.status === "IN_PROCESS")

    return (
        <>
            <DialogHeader className="items-start">
                <LessonStatusBadge lesson={lesson} />
                <DialogTitle>{info.title}</DialogTitle>
                <DialogDescription className="first-letter:uppercase">
                    {formatLessonDate(lesson, locale)} · {formatLessonTimeRange(lesson)}
                </DialogDescription>
            </DialogHeader>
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
        </>
    )
}
