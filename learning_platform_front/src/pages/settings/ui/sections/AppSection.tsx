import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Moon, Sun } from "lucide-react"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { updateUserSettings, type UserFullData } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { UserLanguageEnum } from "@/shared/enums/user"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { SegmentedControl } from "@/shared/ui/SegmentedControl"
import { Switch } from "@/shared/ui/switch"
import { useThemeToggle } from "@/widgets/themeSwitch"

/** Toggles apply and save immediately — no separate "Save" button. */
export function AppSection({ userData }: { userData: UserFullData }) {
    const { t, i18n } = useTranslation()
    const dispatch = useAppDispatch()
    const { isDark, toggleTheme } = useThemeToggle()
    const [language, setLanguage] = useState(userData.userSettings.language)
    const [notifications, setNotifications] = useState(userData.userSettings.isNotificationsEnabled)

    const persist = async (next: { language: UserLanguageEnum; notifications: boolean }, rollback: () => void) => {
        const response = await dispatch(updateUserSettings({
            language: next.language,
            is_notifications_enabled: next.notifications,
            is_2_fa_enabled: userData.userSettings.is2FaEnabled,
        }))
        if (response.meta.requestStatus !== "fulfilled") {
            rollback()
            dispatch(notificationActions.addNotification({ message: t("settings.updateError"), type: "error" }))
        }
    }

    const changeLanguage = (value: UserLanguageEnum) => {
        const previous = language
        setLanguage(value)
        void i18n.changeLanguage(value.toLowerCase())
        void persist({ language: value, notifications }, () => {
            setLanguage(previous)
            void i18n.changeLanguage(previous.toLowerCase())
        })
    }

    const changeNotifications = (value: boolean) => {
        setNotifications(value)
        void persist({ language, notifications: value }, () => setNotifications(!value))
    }

    return (
        <section className="divide-y divide-border rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 lg:px-5">
                <label htmlFor="app-language" className="text-sm font-medium">{t("settings.language")}</label>
                <NativeSelect id="app-language" containerClassName="w-auto" className="min-w-36" value={language} onChange={(e) => changeLanguage(e.target.value as UserLanguageEnum)}>
                    {Object.values(UserLanguageEnum).map((item) => (
                        <option key={item} value={item}>{t(`languages.${item}`)}</option>
                    ))}
                </NativeSelect>
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 lg:px-5">
                <span className="text-sm font-medium">{t("theme")}</span>
                <SegmentedControl<"light" | "dark">
                    ariaLabel={t("theme")}
                    value={isDark ? "dark" : "light"}
                    onChange={(value) => { if ((value === "dark") !== isDark) void toggleTheme() }}
                    options={[
                        { value: "light", label: t("v2.settings.light"), icon: Sun },
                        { value: "dark", label: t("v2.settings.dark"), icon: Moon },
                    ]}
                />
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3.5 lg:px-5">
                <div className="min-w-0">
                    <label htmlFor="app-notifications" className="text-sm font-medium">{t("settings.notifications")}</label>
                    <p className="text-xs text-muted-foreground">{t("settings.notificationsHint")}</p>
                </div>
                <Switch id="app-notifications" checked={notifications} onCheckedChange={(checked: boolean) => changeNotifications(checked)} />
            </div>
        </section>
    )
}
