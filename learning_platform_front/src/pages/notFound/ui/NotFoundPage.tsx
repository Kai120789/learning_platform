import { useTranslation } from "react-i18next"
import { Link } from "react-router-dom"
import { getRouteMain } from "@/app/router/routePaths"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { Logo } from "@/widgets/appShell"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"

export default function NotFoundPage() {
    const { t } = useTranslation()
    useDocumentTitle(t("v2.notFound.title"))

    return (
        <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
            <Logo />
            <p className="font-display text-[88px] leading-none font-semibold"><span className="marker">404</span></p>
            <h1 className="font-display text-2xl font-semibold">{t("v2.notFound.title")}</h1>
            <p className="max-w-sm text-sm text-muted-foreground">{t("v2.notFound.text")}</p>
            <Link to={getRouteMain()} className={buttonVariants({ size: "lg" })}>
                {t("v2.notFound.home")}
            </Link>
        </main>
    )
}
