import { useTheme } from "@teispace/next-themes/client"
import { useTranslation } from "react-i18next"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { updateUserTheme } from "@/entities/user"
import { UserThemeEnum } from "@/shared/enums/user"
import { notificationActions } from "@/features/notifications"

/** Applies the theme instantly and saves it silently; only failures are reported. */
export function useThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme()
    const dispatch = useAppDispatch()
    const { t } = useTranslation()
    const isDark = resolvedTheme === "dark"

    const toggleTheme = async () => {
        const next = isDark ? "light" : "dark"
        setTheme(next)
        const response = await dispatch(updateUserTheme(next === "dark" ? UserThemeEnum.DARK : UserThemeEnum.LIGHT))
        if (response.meta.requestStatus !== "fulfilled") {
            dispatch(notificationActions.addNotification({ message: t("v2.nav.themeError"), type: "error" }))
        }
    }

    return { isDark, toggleTheme }
}
