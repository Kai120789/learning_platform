import type { TFunction } from "i18next"

export type PracticeStatus = "opened" | "completed" | "closed" | "pending"
export type PracticeMock = {
    id: number
    title: string
    groupTitle: string
    subjectTitle: string
    type: "test" | "homework" | "video"
    status: PracticeStatus
    startTime: string
    endTime: string
    exercisesCount: number
    correctAnswersCount?: number
}

export function getSamplePractices(t: TFunction): PracticeMock[] {
    return [
        {
            id: 1,
            title: t("interface.preview.quizQuadraticEquations"),
            groupTitle: t("interface.preview.groupA"),
            subjectTitle: t("interface.preview.mathematics"),
            type: "test",
            status: "opened",
            startTime: "2026-07-22T08:00:00+03:00",
            endTime: "2026-07-28T23:59:00+03:00",
            exercisesCount: 10,
        },
        {
            id: 2,
            title: t("interface.preview.homeworkNewtonSLaws"),
            groupTitle: t("interface.preview.groupB"),
            subjectTitle: t("interface.preview.physics"),
            type: "homework",
            status: "pending",
            startTime: "2026-07-20T08:00:00+03:00",
            endTime: "2026-07-25T23:59:00+03:00",
            exercisesCount: 5,
        },
        {
            id: 3,
            title: t("interface.preview.recordedExamWalkthrough"),
            groupTitle: t("interface.preview.unifiedStateExam2026"),
            subjectTitle: t("interface.preview.unifiedStateExamMathematics"),
            type: "video",
            status: "completed",
            startTime: "2026-07-10T08:00:00+03:00",
            endTime: "2026-07-17T23:59:00+03:00",
            exercisesCount: 1,
            correctAnswersCount: 1,
        },
        {
            id: 4,
            title: t("interface.preview.quizChemicalReactions"),
            groupTitle: t("interface.preview.groupC"),
            subjectTitle: t("interface.preview.chemistry"),
            type: "test",
            status: "closed",
            startTime: "2026-07-01T08:00:00+03:00",
            endTime: "2026-07-07T23:59:00+03:00",
            exercisesCount: 15,
            correctAnswersCount: 12,
        },
    ]
}

