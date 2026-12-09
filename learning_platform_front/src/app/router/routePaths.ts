export enum AppRoutes {
    WELCOME = 'welcome',
    LOGIN = 'login',
    REGISTER = 'register',
    SCHEDULE = 'schedule',
    LESSON = 'lesson',
    PROFILE = 'profile',
    MAIN = 'main',
    MATERIALS = 'materials',
    TUTORS = 'tutors',
    TUTOR = 'tutor',
    SETTINGS = 'settings',
    GROUPS = 'groups',
    GROUP = 'group',
    BOARD = 'board',
    BOARDS = 'boards',
    HOMEWORK = 'homework',
    HOMEWORK_DETAIL = 'homeworkDetail',
    ANALYTICS = 'analytics',
    ADMIN_USERS = 'adminUsers',
    ADMIN_SUBJECTS = 'adminSubjects',
    ADMIN_OVERVIEW = 'adminOverview',
    SERVICES = 'services',
    ORDERS = 'orders',
    PRACTICES = "practices",
    COURSES = 'courses',
    NOT_FOUND = 'notFound',
}

export const getRouteWelcome = () => '/welcome'
export const getRouteLogin = () => '/login'
export const getRouteRegister = () => '/register'
export const getRouteSchedule = () => '/schedule'
export const getRouteLesson = (lessonId: number | string) => `/lessons/${lessonId}`
export const getRouteProfile = () => '/profile'
export const getRouteMain = () => '/'
export const getRouteMaterials = () => '/materials'
export const getRouteTutors = () => '/tutors'
export const getRouteTutor = (tutorId: number | string) => `/tutors/${tutorId}`
export const getRouteSettings = (tab?: string) => (tab ? `/settings?tab=${tab}` : '/settings')
export const getRouteGroups = () => '/groups'
export const getRouteGroup = (groupId: number | string) => `/groups/${groupId}`
export const getRouteBoards = () => '/boards'
export const getRouteBoard = (boardId: number | string, lessonId?: number | string) =>
    lessonId ? `/board/${boardId}?lesson=${lessonId}` : `/board/${boardId}`
export const getRouteHomework = () => '/homework'
export const getRouteHomeworkDetail = (id: number | string) => `/homework/${id}`
export const getRouteAnalytics = () => '/analytics'
export const getRouteAdminUsers = () => '/admin/users'
export const getRouteAdminSubjects = () => '/admin/subjects'
export const getRouteAdminOverview = () => '/admin'
export const getRouteServices = () => '/services'
export const getRouteOrders = () => '/orders'
export const getRouteCourses = () => '/courses'
