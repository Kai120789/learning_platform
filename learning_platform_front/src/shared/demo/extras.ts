import type { TFunction } from "i18next"

const day = 86_400_000
const now = Date.now()
const iso = (offsetDays: number, hour = 18) => {
    const d = new Date(now + offsetDays * day)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
}

export type HomeworkStatus = "assigned" | "submitted" | "review" | "returned" | "accepted"

export type Homework = {
    id: number
    title: string
    subjectId: number
    subject: string
    group: string
    dueAt: string
    status: HomeworkStatus
    tasks: number
    done: number
    submitted: number
    total: number
    score?: number
    description: string
    attachments: { name: string; size: string }[]
}

export function getSampleHomework(t: TFunction): Homework[] {
    return [
        { id: 1, title: t("interface.preview.no13TrigonometricEquations10Problems"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), group: t("interface.preview.smallGroup80"), dueAt: iso(1), status: "assigned", tasks: 10, done: 6, submitted: 2, total: 4, description: t("interface.preview.solveTheEquationsAndSelectThe"), attachments: [{ name: t("interface.preview.problem13PracticeSetPdf"), size: t("interface.preview.12Mb") }] },
        { id: 2, title: t("interface.preview.unifiedStateExamPracticeTestVersion"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), group: t("interface.preview.smallGroup80"), dueAt: iso(4), status: "assigned", tasks: 19, done: 0, submitted: 0, total: 4, description: t("interface.preview.completeTheFullTestIn3"), attachments: [{ name: t("interface.preview.version7Pdf"), size: t("interface.preview.640Kb") }] },
        { id: 3, title: t("interface.preview.no16LoanAndFinanceProblem"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), group: t("interface.preview.mariaKozlova"), dueAt: iso(-1), status: "review", tasks: 6, done: 6, submitted: 1, total: 1, description: t("interface.preview.differentiatedAndAnnuityPayments"), attachments: [] },
        { id: 4, title: t("interface.preview.basicStateExamProblems2021"), subjectId: 2, subject: t("interface.preview.mathematics"), group: t("interface.preview.basicStateExamEveningGroup"), dueAt: iso(-1), status: "review", tasks: 8, done: 8, submitted: 3, total: 4, description: t("interface.preview.equationsInequalitiesAndWordProblems"), attachments: [] },
        { id: 5, title: t("interface.preview.nos68DerivativesAndAntiderivatives"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), group: t("interface.preview.smallGroup80"), dueAt: iso(-3), status: "accepted", tasks: 12, done: 12, submitted: 4, total: 4, score: 11, description: t("interface.preview.part1DerivativeProblems"), attachments: [] },
        { id: 6, title: t("interface.preview.no15LogarithmicInequalities"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), group: t("interface.preview.smallGroup80"), dueAt: iso(-6), status: "returned", tasks: 8, done: 8, submitted: 4, total: 4, score: 5, description: t("interface.preview.redoProblems3And6Check"), attachments: [] },
    ]
}

export function getSampleAnalytics(t: TFunction) {
    return {
        weeks: [t("interface.preview.6WksAgo"), t("interface.preview.5WksAgo"), t("interface.preview.4WksAgo"), t("interface.preview.3WksAgo"), t("interface.preview.2WksAgo"), t("interface.preview.1WkAgo"), t("interface.preview.lastWeek"), t("interface.preview.thisWeek")],
        hours: [11, 12.5, 10, 14, 13.5, 15, 14.5, 9],
        attendance: [0.92, 0.88, 0.9, 0.86, 0.93, 0.95, 0.91, 0.97],
        revenue: 148_600,
        revenueDelta: 0.12,
        avgScore: 74,
        homeworkOnTime: 0.81,
        topStudents: [
            { name: t("interface.preview.mariaKozlova"), group: t("interface.preview.oneOnOne"), score: 84, attendance: 1 },
            { name: t("interface.preview.glebZaytsev"), group: t("interface.preview.smallGroup80"), score: 78, attendance: 0.96 },
            { name: t("interface.preview.ivanPetrov"), group: t("interface.preview.smallGroup80"), score: 72, attendance: 0.93 },
        ],
        atRisk: [
            { name: t("interface.preview.olegSidorov"), group: t("interface.preview.basicStateExamEveningGroup"), reason: t("interface.preview.missedThreeLessonsInARow") },
            { name: t("interface.preview.timurGavrilov"), group: t("interface.preview.oneOnOne"), reason: t("interface.preview.scored48OnThePracticeTest") },
        ],
    }
}

/** Student-side exam preparation (no API yet). */
export function getSampleRequests(t: TFunction) {
    return [
        { id: 1, name: t("interface.preview.timurGavrilov"), studentId: 21, offer: t("interface.preview.oneOnOneAdvancedMathematics"), note: t("interface.preview.grade11Scored48OnThe"), at: new Date(now - 24 * 60_000).toISOString() },
        { id: 2, name: t("interface.preview.veraErshova"), studentId: 22, offer: t("interface.preview.smallGroupBasicStateExam"), note: t("interface.preview.grade9EveningsWorkBest"), at: new Date(now - 3 * 3_600_000).toISOString() },
        { id: 3, name: t("interface.preview.maximKarpov"), studentId: 23, offer: t("interface.preview.smallGroupAdvancedMathematics"), note: t("interface.preview.needHelpWithPart2Problems"), at: new Date(now - 26 * 3_600_000).toISOString() },
    ]
}

export function getSampleAdminStats(t: TFunction) {
    return {
        students: 412, studentsDelta: 0.06,
        tutors: 28, tutorsDelta: 0.04,
        lessonsWeek: 386, lessonsDelta: 0.09,
        cancelRate: 0.034,
        lessonsByDay: [52, 61, 58, 66, 49, 63, 37],
        days: [t("interface.preview.mon"), t("interface.preview.tue"), t("interface.preview.wed"), t("interface.preview.thu"), t("interface.preview.fri"), t("interface.preview.sat"), t("interface.preview.sun")],
        issues: [
            { id: 1, title: t("interface.preview.fourLessonsTodayHaveNoCall"), owner: t("interface.preview.pyotrKuznetsovOlgaBelova"), severity: "warn" as const },
            { id: 2, title: t("interface.preview.aTutorStartedALessonLate"), owner: t("interface.preview.dmitryVolkov1400"), severity: "danger" as const },
            { id: 3, title: t("interface.preview.aNewTutorSProfileNeeds"), owner: t("interface.preview.olgaBelovaRussianLanguage"), severity: "info" as const },
        ],
        signups: [
            { name: t("interface.preview.timurGavrilov"), role: "STUDENT", at: iso(-0.2) },
            { name: t("interface.preview.olgaBelova"), role: "TUTOR", at: iso(-1) },
            { name: t("interface.preview.sofiaTikhonova"), role: "STUDENT", at: iso(-1.4) },
            { name: t("interface.preview.maximKarpov"), role: "STUDENT", at: iso(-2) },
        ],
    }
}

export type ListingKind = "request" | "offer"
export type Listing = {
    id: number
    kind: ListingKind
    title: string
    description: string
    subjectId: number
    subject: string
    price: number
    priceMode: "fixed" | "from" | "upto"
    deadline: string
    authorId: number
    author: string
    authorRole: "STUDENT" | "TUTOR"
    rating?: number
    responses: number
    createdAt: string
}

const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString()

export function getSampleListings(t: TFunction): Listing[] {
    return [
        { id: 1, kind: "request", title: t("interface.preview.reviewATrigonometryTest"), description: t("interface.preview.grade10SixProblemsINeed"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), price: 1500, priceMode: "upto", deadline: iso(3), authorId: 21, author: t("interface.preview.timurGavrilov"), authorRole: "STUDENT", responses: 3, createdAt: hoursAgo(2) },
        { id: 2, kind: "request", title: t("interface.preview.gradeAUnifiedStateExamPractice"), description: t("interface.preview.iCompletedYashchenkoSTestNo"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), price: 1200, priceMode: "fixed", deadline: iso(2), authorId: 11, author: t("interface.preview.ivanPetrov"), authorRole: "STUDENT", responses: 1, createdAt: hoursAgo(5) },
        { id: 3, kind: "request", title: t("interface.preview.unifiedStateExamEssayReviewAnd"), description: t("interface.preview.threeEssaysToGradeAgainstCriteria"), subjectId: 3, subject: t("interface.preview.russianLanguage"), price: 900, priceMode: "upto", deadline: iso(4), authorId: 24, author: t("interface.preview.sofiaTikhonova"), authorRole: "STUDENT", responses: 0, createdAt: hoursAgo(9) },
        { id: 4, kind: "request", title: t("interface.preview.prepareForAMechanicsTestIn"), description: t("interface.preview.kinematicsAndNewtonSLawsI"), subjectId: 4, subject: t("interface.preview.physics"), price: 3000, priceMode: "upto", deadline: iso(5), authorId: 23, author: t("interface.preview.maximKarpov"), authorRole: "STUDENT", responses: 2, createdAt: hoursAgo(26) },
        { id: 5, kind: "offer", title: t("interface.preview.iLlGradeAnAdvancedMathematics"), description: t("interface.preview.rubricBasedGradingAndWrittenAnd"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), price: 1000, priceMode: "fixed", deadline: iso(1), authorId: 1, author: t("interface.preview.annaSmirnova"), authorRole: "TUTOR", rating: 4.9, responses: 7, createdAt: hoursAgo(30) },
        { id: 6, kind: "offer", title: t("interface.preview.problem18WithParametersIn90"), description: t("interface.preview.graphicalAndAnalyticalMethodsPlusTen"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), price: 2500, priceMode: "fixed", deadline: iso(7), authorId: 6, author: t("interface.preview.artyomNikitin"), authorRole: "TUTOR", rating: 4.8, responses: 4, createdAt: hoursAgo(50) },
        { id: 7, kind: "offer", title: t("interface.preview.unifiedStateExamEssayReviewWithin"), description: t("interface.preview.rubricBasedGradingAndAPlan"), subjectId: 3, subject: t("interface.preview.russianLanguage"), price: 600, priceMode: "from", deadline: iso(1), authorId: 3, author: t("interface.preview.elenaMorozova"), authorRole: "TUTOR", rating: 5, responses: 12, createdAt: hoursAgo(72) },
        { id: 8, kind: "offer", title: t("interface.preview.iLlSolveAndExplainA"), description: t("interface.preview.aFullWalkthroughWithARecording"), subjectId: 2, subject: t("interface.preview.mathematics"), price: 1800, priceMode: "fixed", deadline: iso(6), authorId: 2, author: t("interface.preview.pyotrKuznetsov"), authorRole: "TUTOR", rating: 4.7, responses: 3, createdAt: hoursAgo(96) },
    ]
}

/* ---------------- Orders: agreed one-off jobs ---------------- */

export type OrderStatus = "agreed" | "in_progress" | "review" | "done" | "cancelled"
export type Order = {
    id: number
    listingId: number
    title: string
    subject: string
    subjectId: number
    price: number
    deadline: string
    status: OrderStatus
    studentId: number
    student: string
    tutorId: number
    tutor: string
    createdAt: string
}

export function getSampleOrders(t: TFunction): Order[] {
    return [
        { id: 101, listingId: 2, title: t("interface.preview.gradeAUnifiedStateExamPractice"), subject: t("interface.preview.advancedMathematics"), subjectId: 1, price: 1200, deadline: iso(2), status: "in_progress", studentId: 11, student: t("interface.preview.ivanPetrov"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), createdAt: hoursAgo(4) },
        { id: 102, listingId: 5, title: t("interface.preview.iLlGradeAnAdvancedMathematics"), subject: t("interface.preview.advancedMathematics"), subjectId: 1, price: 1000, deadline: iso(-1), status: "review", studentId: 12, student: t("interface.preview.mariaKozlova"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), createdAt: hoursAgo(40) },
        { id: 103, listingId: 1, title: t("interface.preview.reviewATrigonometryTest"), subject: t("interface.preview.advancedMathematics"), subjectId: 1, price: 1500, deadline: iso(3), status: "agreed", studentId: 21, student: t("interface.preview.timurGavrilov"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), createdAt: hoursAgo(1) },
        { id: 104, listingId: 6, title: t("interface.preview.reviewProblem18WithParameters"), subject: t("interface.preview.advancedMathematics"), subjectId: 1, price: 2500, deadline: iso(-8), status: "done", studentId: 11, student: t("interface.preview.ivanPetrov"), tutorId: 6, tutor: t("interface.preview.artyomNikitin"), createdAt: hoursAgo(240) },
        { id: 105, listingId: 8, title: t("interface.preview.iLlSolveAndExplainA2"), subject: t("interface.preview.mathematics"), subjectId: 2, price: 1800, deadline: iso(-12), status: "done", studentId: 14, student: t("interface.preview.dariaLebedeva"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), createdAt: hoursAgo(320) },
        { id: 106, listingId: 3, title: t("interface.preview.unifiedStateExamEssayGrading"), subject: t("interface.preview.russianLanguage"), subjectId: 3, price: 900, deadline: iso(-3), status: "cancelled", studentId: 11, student: t("interface.preview.ivanPetrov"), tutorId: 3, tutor: t("interface.preview.elenaMorozova"), createdAt: hoursAgo(150) },
    ]
}

/* ---------------- Courses: exam-prep programmes ---------------- */

export type Course = {
    id: number
    title: string
    description: string
    subjectId: number
    subject: string
    exam: string
    tutorId: number
    tutor: string
    modules: number
    lessons: number
    students: number
    pricePerMonth: number
    progress?: number
    nextModule?: string
}

export function getSampleCourses(t: TFunction): Course[] {
    return [
        { id: 1, title: t("interface.preview.advancedMathematicsPart2InThree"), description: t("interface.preview.problems1319FromEquationsTo"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), exam: t("interface.preview.unifiedStateExam"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), modules: 7, lessons: 24, students: 38, pricePerMonth: 4900, progress: 0.42, nextModule: t("interface.preview.module4FinancialMathematics") },
        { id: 2, title: t("interface.preview.masterPart1OfTheUnified"), description: t("interface.preview.problems112WithQuickMethods"), subjectId: 1, subject: t("interface.preview.advancedMathematics"), exam: t("interface.preview.unifiedStateExam"), tutorId: 1, tutor: t("interface.preview.annaSmirnova"), modules: 6, lessons: 16, students: 52, pricePerMonth: 3500, progress: 0.9, nextModule: t("interface.preview.module6FinalPracticeTest") },
        { id: 3, title: t("interface.preview.topMarksInBasicStateExam"), description: t("interface.preview.theFullSyllabusAMonthlyPractice"), subjectId: 2, subject: t("interface.preview.mathematics"), exam: t("interface.preview.basicStateExam"), tutorId: 2, tutor: t("interface.preview.pyotrKuznetsov"), modules: 9, lessons: 32, students: 64, pricePerMonth: 3900 },
        { id: 4, title: t("interface.preview.topMarksOnTheUnifiedState"), description: t("interface.preview.criteriaK1K12AnArgumentBank"), subjectId: 3, subject: t("interface.preview.russianLanguage"), exam: t("interface.preview.unifiedStateExam"), tutorId: 3, tutor: t("interface.preview.elenaMorozova"), modules: 5, lessons: 15, students: 41, pricePerMonth: 3200 },
        { id: 5, title: t("interface.preview.physicsMechanicsAndElectrodynamics"), description: t("interface.preview.part2ProblemsWithFullyWorked"), subjectId: 4, subject: t("interface.preview.physics"), exam: t("interface.preview.unifiedStateExam"), tutorId: 6, tutor: t("interface.preview.artyomNikitin"), modules: 8, lessons: 28, students: 23, pricePerMonth: 4500, progress: 0.15, nextModule: t("interface.preview.module2Dynamics") },
        { id: 6, title: t("interface.preview.computerScienceProgrammingProblems"), description: t("interface.preview.pythonForProblems2427With"), subjectId: 5, subject: t("interface.preview.computerScience"), exam: t("interface.preview.unifiedStateExam"), tutorId: 4, tutor: t("interface.preview.dmitryVolkov"), modules: 6, lessons: 20, students: 19, pricePerMonth: 4200 },
    ]
}
