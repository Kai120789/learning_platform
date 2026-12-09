import { Navigate, useLocation } from 'react-router-dom'
import { type JSX } from 'react'
import { useSelector } from 'react-redux'
import { getRouteLogin } from '@/app/router/routePaths'
import { getIsAuth, getIsInitialized } from '@/entities/user'
import { InlineLoader } from '@/shared/ui/States'

type AuthProviderProps = {
    children: JSX.Element
}

export function AuthProvider({ children }: AuthProviderProps) {
    const isAuth = useSelector(getIsAuth)
    const isInitialized = useSelector(getIsInitialized)
    const location = useLocation()

    if (!isInitialized) {
        return <InlineLoader className="min-h-[60vh]" />
    }

    if (!isAuth) {
        return <Navigate to={getRouteLogin()} state={{ from: location }} replace />
    }

    return children
}
