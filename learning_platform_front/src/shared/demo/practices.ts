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

export const mockPractices: PracticeMock[] = [
    {
        id: 1,
        title: "Тест: квадратные уравнения",
        groupTitle: "Группа А",
        subjectTitle: "Математика",
        type: "test",
        status: "opened",
        startTime: "2026-07-22T08:00:00+03:00",
        endTime: "2026-07-28T23:59:00+03:00",
        exercisesCount: 10,
    },
    {
        id: 2,
        title: "ДЗ: законы Ньютона",
        groupTitle: "Группа Б",
        subjectTitle: "Физика",
        type: "homework",
        status: "pending",
        startTime: "2026-07-20T08:00:00+03:00",
        endTime: "2026-07-25T23:59:00+03:00",
        exercisesCount: 5,
    },
    {
        id: 3,
        title: "Видео-разбор варианта",
        groupTitle: "ЕГЭ-2026",
        subjectTitle: "Математика ЕГЭ",
        type: "video",
        status: "completed",
        startTime: "2026-07-10T08:00:00+03:00",
        endTime: "2026-07-17T23:59:00+03:00",
        exercisesCount: 1,
        correctAnswersCount: 1,
    },
    {
        id: 4,
        title: "Тест: химические реакции",
        groupTitle: "Группа В",
        subjectTitle: "Химия",
        type: "test",
        status: "closed",
        startTime: "2026-07-01T08:00:00+03:00",
        endTime: "2026-07-07T23:59:00+03:00",
        exercisesCount: 15,
        correctAnswersCount: 12,
    },
]

