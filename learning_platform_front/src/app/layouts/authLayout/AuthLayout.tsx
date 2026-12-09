import { getRouteMain } from "@/app/router/routePaths"
import { getIsAuth } from "@/entities/user"
import { useEffect } from "react"
import { useSelector } from "react-redux"
import { Outlet, useLocation, useNavigate } from "react-router-dom"

type AuthLayoutProps = {
    /** Allow signed-in users to stay (e.g. on the 404 page). */
    allowAuthenticated?: boolean
}

export function AuthLayout({ allowAuthenticated = false }: AuthLayoutProps) {
    const isAuth = useSelector(getIsAuth)
    const navigate = useNavigate()
    const location = useLocation()

    useEffect(() => {
        if (isAuth && !allowAuthenticated) {
            const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
            navigate(from || getRouteMain(), { replace: true })
        }
    }, [allowAuthenticated, isAuth, location.state, navigate])

    return (
        <div className="min-h-dvh bg-background">
            <Outlet />
        </div>
    )
}
