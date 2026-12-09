import { useCallback, useEffect } from "react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import {
    getLessons,
    getLessonsByStudentId,
    getLessonsByTutorId,
    getLessonsError,
    getLessonsIsLoading,
} from "@/entities/lesson"
import { getAllGroups, loadGroupsByRole } from "@/entities/group"
import { getUserFullData, getUserRole, useCanEdit } from "@/entities/user"

/** Loads the current user's lessons once and exposes loading/error/reload. */
export function useLessons() {
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const userId = useAppSelector(getUserFullData)?.user.userID
    const lessons = useAppSelector(getLessons)
    const isLoading = useAppSelector(getLessonsIsLoading)
    const error = useAppSelector(getLessonsError)

    const reload = useCallback(() => {
        if (!userId) return
        dispatch(canEdit ? getLessonsByTutorId(userId) : getLessonsByStudentId(userId))
    }, [canEdit, dispatch, userId])

    useEffect(() => {
        reload()
    }, [reload])

    return {
        lessons: lessons ?? [],
        isInitialLoading: lessons === null && !error,
        isLoading,
        hasError: Boolean(error) && (lessons === null || lessons.length === 0),
        reload,
    }
}

/** Loads groups for the current role if they are not in the store yet. */
export function useGroups() {
    const dispatch = useAppDispatch()
    const role = useAppSelector(getUserRole)
    const groups = useAppSelector(getAllGroups)
    const error = useAppSelector(state => state.group.error)

    const reload = useCallback(() => {
        const action = loadGroupsByRole(role)
        if (action) dispatch(action)
    }, [dispatch, role])


    return { groups: groups ?? [], isInitialLoading: groups === null && !error, hasError: groups === null && Boolean(error), reload }
}
