import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Loader2 } from "lucide-react"
import { getRouteMain, getRouteRegister } from "@/app/router/routePaths"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserData } from "@/entities/user"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { PasswordInput } from "@/shared/ui/PasswordInput"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { login } from "../api/login"

export function LoginForm() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()
    const dispatch = useAppDispatch()
    useDocumentTitle(t("auth.login.title"))

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [submitting, setSubmitting] = useState(false)

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!email.trim() || !password) {
            setError(t("v2.auth.fillBoth"))
            return
        }
        setSubmitting(true)
        setError(null)
        const response = await dispatch(login({ email: email.trim(), password }))
        if (response.meta.requestStatus !== "fulfilled") {
            setSubmitting(false)
            setError(t("v2.auth.wrongCredentials"))
            return
        }
        await dispatch(getUserData())
        setSubmitting(false)
        const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
        navigate(from || getRouteMain(), { replace: true })
    }

    return (
        <div className="space-y-8">
            <div className="space-y-2">
                <h1 className="font-display text-[28px] leading-tight font-semibold">{t("interface.auth.login.welcomeBack")}</h1>
                <p className="text-muted-foreground">{t("interface.auth.login.signInToViewYourSchedule")}</p>
            </div>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                    <label htmlFor="email" className="text-sm font-medium">{t("auth.login.email")}</label>
                    <Input id="email" type="email" inputMode="email" autoComplete="email" autoFocus className="h-12" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} placeholder="name@example.com" />
                </div>
                <div className="space-y-1.5">
                    <label htmlFor="password" className="text-sm font-medium">{t("auth.login.password")}</label>
                    <PasswordInput id="password" autoComplete="current-password" className="h-12" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={Boolean(error)} />
                </div>
                {error && <p className="rounded-xl bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-sm text-[var(--status-danger-fg)]" role="alert">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    {t("auth.login.submit")}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                    {t("auth.login.noAccount")}{" "}
                    <Link to={getRouteRegister()} className="font-medium text-primary hover:underline">{t("auth.login.registerLink")}</Link>
                </p>
            </form>
        </div>
    )
}
