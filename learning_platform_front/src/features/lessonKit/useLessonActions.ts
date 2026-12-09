import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { updateLessonStatus, type LessonData, type LessonStatus } from "@/entities/lesson"
import { notificationActions } from "@/features/notifications"
import { useConfirm } from "@/shared/ui/confirmContext"

/** Start / complete / cancel with confirmation and a per-lesson pending state. */
export function useLessonActions() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const confirm = useConfirm()
    const [pendingId, setPendingId] = useState<number | null>(null)

    const setStatus = async (lesson: LessonData, status: LessonStatus, successKey: string, errorKey: string) => {
        setPendingId(lesson.id)
        const response = await dispatch(updateLessonStatus({ lessonID: lesson.id, status }))
        setPendingId(null)
        const ok = response.meta.requestStatus === "fulfilled"
        dispatch(notificationActions.addNotification({
            message: t(ok ? successKey : errorKey),
            type: ok ? "success" : "error",
        }))
        return ok
    }

    const start = (lesson: LessonData) =>
        setStatus(lesson, "IN_PROCESS", "lessons.startSuccess", "lessons.startError")

    const complete = async (lesson: LessonData) => {
        const ok = await confirm({
            title: t("v2.lessonActions.completeTitle"),
            description: t("v2.lessonActions.completeText"),
            confirmText: t("v2.lessonActions.complete"),
        })
        if (!ok) return false
        return setStatus(lesson, "COMPLETED", "lessons.completeSuccess", "lessons.completeError")
    }

    const cancel = async (lesson: LessonData) => {
        const ok = await confirm({
            title: t("v2.lessonActions.cancelTitle"),
            description: t("v2.lessonActions.cancelText"),
            confirmText: t("v2.lessonActions.cancel"),
            cancelText: t("v2.lessonActions.keep"),
            tone: "danger",
        })
        if (!ok) return false
        return setStatus(lesson, "CANCELLED", "lessons.cancelSuccess", "lessons.cancelError")
    }

    return {
        start,
        complete,
        cancel,
        isPending: (lessonId: number) => pendingId === lessonId,
    }
}
