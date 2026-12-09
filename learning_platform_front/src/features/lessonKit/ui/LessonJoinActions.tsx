import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { Check, ExternalLink, Layout, Link2, Loader2, Play } from "lucide-react"
import { getRouteBoard } from "@/app/router/routePaths"
import { getLessonPhase, type LessonData } from "@/entities/lesson"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { useLessonActions } from "../useLessonActions"

type LessonJoinActionsProps = {
    lesson: LessonData
    canEdit: boolean
    onEdit?: (lesson: LessonData) => void
    layout?: "row" | "stack"
    size?: "default" | "lg"
    showStatusActions?: boolean
    className?: string
    tone?: "default" | "onBrand"
}

/**
 * Call + board buttons that are available before the lesson starts, plus the
 * tutor's status action. The call button becomes primary 15 min before start.
 */
export function LessonJoinActions({
    lesson,
    canEdit,
    onEdit,
    layout = "row",
    size = "default",
    showStatusActions = true,
    className,
    tone = "default",
}: LessonJoinActionsProps) {
    const { t } = useTranslation()
    const actions = useLessonActions()
    const phase = getLessonPhase(lesson)
    const pending = actions.isPending(lesson.id)

    if (phase === "cancelled" || phase === "completed") return null

    const callIsPrimary = phase === "soon" || phase === "live" || phase === "overdue"
    const btnSize = size === "lg" ? "lg" : "default"
    const full = layout === "stack" ? "w-full justify-center" : undefined
    const onBrand = tone === "onBrand"
    const primaryVariant = onBrand ? "marker" : callIsPrimary ? "default" : "outline"
    const secondaryClass = onBrand ? "border-white/20 bg-white/10 text-brand-foreground hover:bg-white/18 hover:border-white/30" : ""

    return (
        <div className={cn(layout === "stack" ? "flex flex-col gap-2" : "flex flex-wrap items-center gap-2", className)}>
            {lesson.meetLink ? (
                <a
                    href={lesson.meetLink}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(buttonVariants({ variant: primaryVariant, size: btnSize }), full)}
                >
                    <ExternalLink className="size-4" />
                    {t("v2.lesson.joinCall")}
                </a>
            ) : canEdit ? (
                <Button variant={onBrand ? "marker" : "outline"} size={btnSize} className={full} onClick={() => onEdit?.(lesson)}>
                    <Link2 className="size-4" />
                    {t("v2.lesson.addCallLink")}
                </Button>
            ) : (
                <span className={cn("inline-flex items-center text-sm", onBrand ? "text-brand-foreground/70" : "text-muted-foreground", full)}>
                    {t("v2.lesson.noCallLinkYet")}
                </span>
            )}

            {lesson.boardId && (
                <Link
                    to={getRouteBoard(lesson.boardId, lesson.id)}
                    className={cn(buttonVariants({ variant: "outline", size: btnSize }), full, secondaryClass)}
                >
                    <Layout className="size-4" />
                    {t("v2.lesson.openBoard")}
                </Link>
            )}

            {canEdit && showStatusActions && phase !== "live" && (
                <Button
                    variant="outline"
                    size={btnSize}
                    className={cn(full, secondaryClass)}
                    disabled={pending}
                    onClick={() => actions.start(lesson)}
                >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
                    {t("v2.lesson.start")}
                </Button>
            )}

            {canEdit && showStatusActions && phase === "live" && (
                <Button
                    variant="outline"
                    size={btnSize}
                    className={cn(full, secondaryClass)}
                    disabled={pending}
                    onClick={() => actions.complete(lesson)}
                >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                    {t("v2.lessonActions.complete")}
                </Button>
            )}
        </div>
    )
}
