import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router-dom"
import { GraduationCap, Settings, Shield, User, type LucideIcon } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { cn } from "@/shared/lib/utils"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { InlineLoader } from "@/shared/ui/States"
import { TutorTeachingSettings } from "@/widgets/tutorTeachingSettings"
import { AccountSection } from "./sections/AccountSection"
import { AppSection } from "./sections/AppSection"
import { ProfileSection } from "./sections/ProfileSection"

type Tab = "profile" | "account" | "teaching" | "app"

export default function SettingsPage() {
    const { t } = useTranslation()
    const userData = useAppSelector(getUserFullData)
    const canEdit = useCanEdit()
    const [params, setParams] = useSearchParams()

    const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
        { id: "profile", label: t("settings.tabs.profile"), icon: User },
        { id: "account", label: t("settings.tabs.account"), icon: Shield },
        ...(canEdit ? [{ id: "teaching" as Tab, label: t("settings.tabs.teaching"), icon: GraduationCap }] : []),
        { id: "app", label: t("v2.settings.tabApp"), icon: Settings },
    ]
    const requested = params.get("tab") as Tab | null
    const active: Tab = tabs.some((tab) => tab.id === requested) ? requested! : "profile"

    return (
        <PageContainer className="settings-page">
            <PageHeader title={t("settings.title")} description={t("settings.subtitle")} />
            <div className="flex flex-col gap-5 lg:flex-row lg:gap-8">
                <nav aria-label={t("settings.title")} className="lg:sticky lg:top-6 lg:w-52 lg:shrink-0 lg:self-start">
                    <ul className="flex flex-wrap gap-1 lg:flex-col">
                        {tabs.map(({ id, label, icon: Icon }) => (
                            <li key={id}>
                                <button
                                    type="button"
                                    aria-current={active === id ? "page" : undefined}
                                    onClick={() => setParams(id === "profile" ? {} : { tab: id }, { replace: true })}
                                    className={cn(
                                        "flex h-10 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors",
                                        active === id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                                    )}
                                >
                                    <Icon className="size-4 shrink-0" aria-hidden />
                                    {label}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>
                <div className="min-w-0 max-w-3xl flex-1">
                    {!userData ? (
                        <InlineLoader />
                    ) : active === "profile" ? (
                        <ProfileSection key={userData.user.userID} userData={userData} />
                    ) : active === "account" ? (
                        <AccountSection userData={userData} />
                    ) : active === "teaching" ? (
                        <TutorTeachingSettings />
                    ) : (
                        <AppSection userData={userData} />
                    )}
                </div>
            </div>
        </PageContainer>
    )
}
