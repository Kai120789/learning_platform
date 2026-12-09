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

export const homework: Homework[] = [
    { id: 1, title: "№ 13: тригонометрические уравнения, 10 задач", subjectId: 1, subject: "Профильная математика", group: "Мини-группа 80+", dueAt: iso(1), status: "assigned", tasks: 10, done: 6, submitted: 2, total: 4, description: "Решите уравнения и отберите корни на промежутке. В задачах 7–10 оформите решение полностью, как на экзамене.", attachments: [{ name: "Задание 13 — подборка.pdf", size: "1,2 МБ" }] },
    { id: 2, title: "Пробник ЕГЭ, вариант 7", subjectId: 1, subject: "Профильная математика", group: "Мини-группа 80+", dueAt: iso(4), status: "assigned", tasks: 19, done: 0, submitted: 0, total: 4, description: "Полный вариант на время: 3 часа 55 минут. Загрузите фото бланков первой и второй части.", attachments: [{ name: "Вариант 7.pdf", size: "640 КБ" }] },
    { id: 3, title: "№ 16: экономическая задача, кредиты", subjectId: 1, subject: "Профильная математика", group: "Мария Козлова", dueAt: iso(-1), status: "review", tasks: 6, done: 6, submitted: 1, total: 1, description: "Дифференцированные и аннуитетные платежи.", attachments: [] },
    { id: 4, title: "ОГЭ № 20–21: алгебра второй части", subjectId: 2, subject: "Математика", group: "ОГЭ · вечерняя группа", dueAt: iso(-1), status: "review", tasks: 8, done: 8, submitted: 3, total: 4, description: "Уравнения, неравенства и текстовые задачи.", attachments: [] },
    { id: 5, title: "№ 6–8: производная и первообразная", subjectId: 1, subject: "Профильная математика", group: "Мини-группа 80+", dueAt: iso(-3), status: "accepted", tasks: 12, done: 12, submitted: 4, total: 4, score: 11, description: "Задачи первой части на производную.", attachments: [] },
    { id: 6, title: "№ 15: логарифмические неравенства", subjectId: 1, subject: "Профильная математика", group: "Мини-группа 80+", dueAt: iso(-6), status: "returned", tasks: 8, done: 8, submitted: 4, total: 4, score: 5, description: "Исправьте задачи 3 и 6 — потеряна ОДЗ.", attachments: [] },
]

export const analytics = {
    weeks: ["6 нед", "5 нед", "4 нед", "3 нед", "2 нед", "1 нед", "Прошлая", "Эта"],
    hours: [11, 12.5, 10, 14, 13.5, 15, 14.5, 9],
    attendance: [0.92, 0.88, 0.9, 0.86, 0.93, 0.95, 0.91, 0.97],
    revenue: 148_600,
    revenueDelta: 0.12,
    avgScore: 74,
    homeworkOnTime: 0.81,
    topStudents: [
        { name: "Мария Козлова", group: "Индивидуально", score: 84, attendance: 1 },
        { name: "Глеб Зайцев", group: "Мини-группа 80+", score: 78, attendance: 0.96 },
        { name: "Иван Петров", group: "Мини-группа 80+", score: 72, attendance: 0.93 },
    ],
    atRisk: [
        { name: "Олег Сидоров", group: "ОГЭ · вечерняя группа", reason: "Пропустил 3 занятия подряд" },
        { name: "Тимур Гаврилов", group: "Индивидуально", reason: "Пробник 48 при цели 70" },
    ],
}

/** Student-side exam preparation (no API yet). */
export const tutorRequests = [
    { id: 1, name: "Тимур Гаврилов", studentId: 21, offer: "Индивидуально · ЕГЭ профиль", note: "11 класс, пробник 48, хочу 70+", at: new Date(now - 24 * 60_000).toISOString() },
    { id: 2, name: "Вера Ершова", studentId: 22, offer: "Мини-группа · ОГЭ", note: "9 класс, удобно по вечерам", at: new Date(now - 3 * 3_600_000).toISOString() },
    { id: 3, name: "Максим Карпов", studentId: 23, offer: "Мини-группа · ЕГЭ профиль", note: "Нужна вторая часть, № 13–16", at: new Date(now - 26 * 3_600_000).toISOString() },
]

export const adminStats = {
    students: 412, studentsDelta: 0.06,
    tutors: 28, tutorsDelta: 0.04,
    lessonsWeek: 386, lessonsDelta: 0.09,
    cancelRate: 0.034,
    lessonsByDay: [52, 61, 58, 66, 49, 63, 37],
    days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    issues: [
        { id: 1, title: "4 занятия без ссылки на звонок сегодня", owner: "Пётр Кузнецов, Ольга Белова", severity: "warn" as const },
        { id: 2, title: "Репетитор не начал занятие вовремя", owner: "Дмитрий Волков · 14:00", severity: "danger" as const },
        { id: 3, title: "Новый репетитор ждёт проверки анкеты", owner: "Ольга Белова · русский язык", severity: "info" as const },
    ],
    signups: [
        { name: "Тимур Гаврилов", role: "STUDENT", at: iso(-0.2) },
        { name: "Ольга Белова", role: "TUTOR", at: iso(-1) },
        { name: "София Тихонова", role: "STUDENT", at: iso(-1.4) },
        { name: "Максим Карпов", role: "STUDENT", at: iso(-2) },
    ],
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

export const listings: Listing[] = [
    { id: 1, kind: "request", title: "Разобрать контрольную по тригонометрии", description: "10 класс, 6 задач, нужно понять решение, а не просто ответы. Созвон на час до четверга.", subjectId: 1, subject: "Профильная математика", price: 1500, priceMode: "upto", deadline: iso(3), authorId: 21, author: "Тимур Гаврилов", authorRole: "STUDENT", responses: 3, createdAt: hoursAgo(2) },
    { id: 2, kind: "request", title: "Проверить пробник ЕГЭ, вторая часть", description: "Решил вариант Ященко № 7, хочу, чтобы проверили задания 13–19 по критериям и прокомментировали.", subjectId: 1, subject: "Профильная математика", price: 1200, priceMode: "fixed", deadline: iso(2), authorId: 11, author: "Иван Петров", authorRole: "STUDENT", responses: 1, createdAt: hoursAgo(5) },
    { id: 3, kind: "request", title: "Сочинение ЕГЭ: проверка и разбор ошибок", description: "Три сочинения по тексту, нужна оценка по критериям К1–К12.", subjectId: 3, subject: "Русский язык", price: 900, priceMode: "upto", deadline: iso(4), authorId: 24, author: "София Тихонова", authorRole: "STUDENT", responses: 0, createdAt: hoursAgo(9) },
    { id: 4, kind: "request", title: "Подготовка к зачёту по механике за 2 занятия", description: "Кинематика и законы Ньютона. Нужны два занятия на этой неделе.", subjectId: 4, subject: "Физика", price: 3000, priceMode: "upto", deadline: iso(5), authorId: 23, author: "Максим Карпов", authorRole: "STUDENT", responses: 2, createdAt: hoursAgo(26) },
    { id: 5, kind: "offer", title: "Проверю пробник ЕГЭ по профильной математике", description: "Проверка по критериям ФИПИ, разбор каждой ошибки письменно и голосом. Ответ в течение суток.", subjectId: 1, subject: "Профильная математика", price: 1000, priceMode: "fixed", deadline: iso(1), authorId: 1, author: "Анна Смирнова", authorRole: "TUTOR", rating: 4.9, responses: 7, createdAt: hoursAgo(30) },
    { id: 6, kind: "offer", title: "Разбор задания № 18 (параметры) — 90 минут", description: "Графический и аналитический способы, подборка из 10 задач после занятия.", subjectId: 1, subject: "Профильная математика", price: 2500, priceMode: "fixed", deadline: iso(7), authorId: 6, author: "Артём Никитин", authorRole: "TUTOR", rating: 4.8, responses: 4, createdAt: hoursAgo(50) },
    { id: 7, kind: "offer", title: "Сочинение ЕГЭ: проверка за 24 часа", description: "Оценка по критериям и план, как поднять баллы за аргументацию.", subjectId: 3, subject: "Русский язык", price: 600, priceMode: "from", deadline: iso(1), authorId: 3, author: "Елена Морозова", authorRole: "TUTOR", rating: 5, responses: 12, createdAt: hoursAgo(72) },
    { id: 8, kind: "offer", title: "Решу и объясню вариант ОГЭ по математике", description: "Разбор полного варианта с записью созвона.", subjectId: 2, subject: "Математика", price: 1800, priceMode: "fixed", deadline: iso(6), authorId: 2, author: "Пётр Кузнецов", authorRole: "TUTOR", rating: 4.7, responses: 3, createdAt: hoursAgo(96) },
]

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

export const orders: Order[] = [
    { id: 101, listingId: 2, title: "Проверить пробник ЕГЭ, вторая часть", subject: "Профильная математика", subjectId: 1, price: 1200, deadline: iso(2), status: "in_progress", studentId: 11, student: "Иван Петров", tutorId: 1, tutor: "Анна Смирнова", createdAt: hoursAgo(4) },
    { id: 102, listingId: 5, title: "Проверю пробник ЕГЭ по профильной математике", subject: "Профильная математика", subjectId: 1, price: 1000, deadline: iso(-1), status: "review", studentId: 12, student: "Мария Козлова", tutorId: 1, tutor: "Анна Смирнова", createdAt: hoursAgo(40) },
    { id: 103, listingId: 1, title: "Разобрать контрольную по тригонометрии", subject: "Профильная математика", subjectId: 1, price: 1500, deadline: iso(3), status: "agreed", studentId: 21, student: "Тимур Гаврилов", tutorId: 1, tutor: "Анна Смирнова", createdAt: hoursAgo(1) },
    { id: 104, listingId: 6, title: "Разбор задания № 18 (параметры)", subject: "Профильная математика", subjectId: 1, price: 2500, deadline: iso(-8), status: "done", studentId: 11, student: "Иван Петров", tutorId: 6, tutor: "Артём Никитин", createdAt: hoursAgo(240) },
    { id: 105, listingId: 8, title: "Решу и объясню вариант ОГЭ", subject: "Математика", subjectId: 2, price: 1800, deadline: iso(-12), status: "done", studentId: 14, student: "Дарья Лебедева", tutorId: 1, tutor: "Анна Смирнова", createdAt: hoursAgo(320) },
    { id: 106, listingId: 3, title: "Сочинение ЕГЭ: проверка", subject: "Русский язык", subjectId: 3, price: 900, deadline: iso(-3), status: "cancelled", studentId: 11, student: "Иван Петров", tutorId: 3, tutor: "Елена Морозова", createdAt: hoursAgo(150) },
]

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

export const courses: Course[] = [
    { id: 1, title: "Вторая часть профиля за 3 месяца", description: "Задания 13–19: от уравнений до параметров. Два вебинара в неделю и проверка домашек.", subjectId: 1, subject: "Профильная математика", exam: "ЕГЭ", tutorId: 1, tutor: "Анна Смирнова", modules: 7, lessons: 24, students: 38, pricePerMonth: 4900, progress: 0.42, nextModule: "Модуль 4. Экономическая задача" },
    { id: 2, title: "Первая часть ЕГЭ без ошибок", description: "Задания 1–12: быстрые приёмы и разбор типичных ловушек.", subjectId: 1, subject: "Профильная математика", exam: "ЕГЭ", tutorId: 1, tutor: "Анна Смирнова", modules: 6, lessons: 16, students: 52, pricePerMonth: 3500, progress: 0.9, nextModule: "Модуль 6. Итоговый пробник" },
    { id: 3, title: "ОГЭ по математике на пятёрку", description: "Вся программа ОГЭ, пробник раз в месяц, геометрия второй части.", subjectId: 2, subject: "Математика", exam: "ОГЭ", tutorId: 2, tutor: "Пётр Кузнецов", modules: 9, lessons: 32, students: 64, pricePerMonth: 3900 },
    { id: 4, title: "Сочинение ЕГЭ на максимум", description: "Критерии К1–К12, банк аргументов, еженедельные проверки.", subjectId: 3, subject: "Русский язык", exam: "ЕГЭ", tutorId: 3, tutor: "Елена Морозова", modules: 5, lessons: 15, students: 41, pricePerMonth: 3200 },
    { id: 5, title: "Физика: механика и электродинамика", description: "Задачи второй части с подробным оформлением.", subjectId: 4, subject: "Физика", exam: "ЕГЭ", tutorId: 6, tutor: "Артём Никитин", modules: 8, lessons: 28, students: 23, pricePerMonth: 4500, progress: 0.15, nextModule: "Модуль 2. Динамика" },
    { id: 6, title: "Информатика: задачи на программирование", description: "Python для заданий 24–27, разбор реальных вариантов.", subjectId: 5, subject: "Информатика", exam: "ЕГЭ", tutorId: 4, tutor: "Дмитрий Волков", modules: 6, lessons: 20, students: 19, pricePerMonth: 4200 },
]
