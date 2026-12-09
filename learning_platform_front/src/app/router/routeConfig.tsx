import { PracticesPage } from "@/pages/practices"
import { AppRoutes, getRouteHomework, getRouteHomeworkDetail, getRouteAnalytics, getRouteAdminUsers, getRouteAdminSubjects, getRouteAdminOverview, getRouteServices, getRouteOrders, getRouteCourses, getRouteBoard, getRouteBoards, getRouteGroup, getRouteGroups, getRouteLesson, getRouteLogin, getRouteMain, getRouteMaterials, getRouteProfile, getRouteRegister, getRouteSchedule, getRouteSettings, getRouteTutor, getRouteTutors, getRouteWelcome } from './routePaths'
import type { AppRoutesProps } from './AppRouter'
import { WelcomePage } from '@/pages/welcome'
import { LoginPage } from '@/pages/login'
import { AdminOverviewPage, MainPage } from '@/pages/main'
import { ServicesPage } from '@/pages/services'
import { OrdersPage } from '@/pages/orders'
import { CoursesPage } from '@/pages/courses'
import { MaterialsPage } from '@/pages/materials'
import { ProfilePage } from '@/pages/profile'
import { SchedulePage } from '@/pages/schedule'
import { LessonPage } from '@/pages/lesson'
import { TutorsPage } from '@/pages/tutors'
import { TutorPage } from '@/pages/tutor'
import { SettingsPage } from '@/pages/settings'
import { AuthLayout, BoardLayout, GuestLayout, MainLayout } from '../layouts'
import { RegisterPage } from '@/pages/registration'
import { GroupsPage } from '@/pages/groups'
import { GroupPage } from '@/pages/group'
import { BoardPage } from '@/pages/board'
import { BoardsPage } from '@/pages/boards'
import { NotFoundPage } from '@/pages/notFound'
import { HomeworkDetailPage, HomeworkPage } from '@/pages/homework'
import { AnalyticsPage } from '@/pages/analytics'
import { AdminUsersPage } from '@/pages/adminUsers'
import { AdminSubjectsPage } from '@/pages/adminSubjects'

export const routeConfig: Record<AppRoutes, AppRoutesProps> = {
    [AppRoutes.WELCOME]: { path: getRouteWelcome(), element: <WelcomePage />, authOnly: false, layout: <GuestLayout /> },
    [AppRoutes.LOGIN]: { path: getRouteLogin(), element: <LoginPage />, authOnly: false, layout: <AuthLayout /> },
    [AppRoutes.REGISTER]: { path: getRouteRegister(), element: <RegisterPage />, authOnly: false, layout: <AuthLayout /> },
    [AppRoutes.MAIN]: { path: getRouteMain(), element: <MainPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.SCHEDULE]: { path: getRouteSchedule(), element: <SchedulePage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.LESSON]: { path: getRouteLesson(':lessonId'), element: <LessonPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.GROUPS]: { path: getRouteGroups(), element: <GroupsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.GROUP]: { path: getRouteGroup(':groupId'), element: <GroupPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.MATERIALS]: { path: getRouteMaterials(), element: <MaterialsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.TUTORS]: { path: getRouteTutors(), element: <TutorsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.TUTOR]: { path: getRouteTutor(':tutorId'), element: <TutorPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.PROFILE]: { path: getRouteProfile(), element: <ProfilePage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.SETTINGS]: { path: getRouteSettings(), element: <SettingsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.BOARDS]: { path: getRouteBoards(), element: <BoardsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.BOARD]: { path: getRouteBoard(':boardId'), element: <BoardPage />, authOnly: true, layout: <BoardLayout /> },
    [AppRoutes.HOMEWORK]: { path: getRouteHomework(), element: <HomeworkPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.HOMEWORK_DETAIL]: { path: getRouteHomeworkDetail(':homeworkId'), element: <HomeworkDetailPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.ANALYTICS]: { path: getRouteAnalytics(), element: <AnalyticsPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.ADMIN_USERS]: { path: getRouteAdminUsers(), element: <AdminUsersPage />, adminOnly: true, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.ADMIN_SUBJECTS]: { path: getRouteAdminSubjects(), element: <AdminSubjectsPage />, adminOnly: true, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.ADMIN_OVERVIEW]: { path: getRouteAdminOverview(), element: <AdminOverviewPage />, adminOnly: true, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.SERVICES]: { path: getRouteServices(), element: <ServicesPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.ORDERS]: { path: getRouteOrders(), element: <OrdersPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.PRACTICES]: { path: "/practices", element: <PracticesPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.COURSES]: { path: getRouteCourses(), element: <CoursesPage />, authOnly: true, layout: <MainLayout /> },
    [AppRoutes.NOT_FOUND]: { path: '*', element: <NotFoundPage />, authOnly: false, layout: <AuthLayout allowAuthenticated /> },
}
