import { getUserRole } from "@/entities/user"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { UserRoleEnum } from "@/shared/enums/user"
import { Navigate, Route, Routes, type RouteProps } from 'react-router-dom'
import { Suspense, type JSX } from 'react'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { routeConfig } from './routeConfig'
import { AuthProvider } from '@/app/providers'
import { NotificationList } from '@/features/notifications'
import { InlineLoader } from '@/shared/ui/States'
import { useHtmlLang } from '@/shared/lib/useHtmlLang'

export type AppRoutesProps = RouteProps & {
    authOnly?: boolean
    adminOnly?: boolean
    layout: JSX.Element
}

export function AppRouter() {
    const role = useAppSelector(getUserRole)
    useHtmlLang()

    const render = (route: AppRoutesProps) => {
        const element = (
            <Suspense fallback={<InlineLoader className="min-h-[50vh]" />}>
                {route.adminOnly && role !== UserRoleEnum.ADMIN ? <Navigate to="/" replace /> : route.element}
            </Suspense>
        )

        return (
            <Route key={route.path} element={route.layout}>
                <Route
                    path={route.path}
                    element={route.authOnly ? <AuthProvider>{element}</AuthProvider> : element}
                />
            </Route>
        )
    }

    return (
        <>
            <NotificationList />
            <ToastContainer
                position="top-right"
                autoClose={4500}
                hideProgressBar={false}
                newestOnTop
                closeOnClick
                pauseOnFocusLoss
                draggable={false}
                pauseOnHover
                toastClassName="app-toast"
                progressClassName="app-toast-progress"
                closeButton
            />
            <Routes>
                {Object.values(routeConfig).map((item) => render(item))}
            </Routes>
        </>
    )
}
