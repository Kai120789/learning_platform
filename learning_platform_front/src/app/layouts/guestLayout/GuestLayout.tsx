import { Outlet, useNavigate } from "react-router-dom"
import { useEffect } from "react"
import { useSelector } from "react-redux"
import { getRouteMain } from "@/app/router/routePaths"
import { getIsAuth } from "@/entities/user"

export function GuestLayout() {
    const isAuth = useSelector(getIsAuth)
    const navigate = useNavigate()

    useEffect(() => {
        if (isAuth) navigate(getRouteMain(), { replace: true })
    }, [isAuth, navigate])

    return <Outlet />
}
