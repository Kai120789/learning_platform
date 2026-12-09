import { useTranslation } from "react-i18next"
import type { UserFullData } from "@/entities/user"

export function AccountSection({ userData }: { userData: UserFullData }) {
    const { t } = useTranslation()
    const tg = userData.userInfo.tgLink
    const rows = [
        { label: t("settings.email"), value: userData.user.email },
        {
            label: t("settings.telegram"),
            value: tg
                ? <a href={tg.startsWith("http") ? tg : `https://t.me/${tg.replace(/^@/, "")}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">{tg}</a>
                : <span className="text-muted-foreground">{t("v2.settings.notSet")}</span>,
        },
        { label: t("settings.password"), value: "••••••••" },
    ]

    return (
        <section className="rounded-xl border border-border bg-card">
            <dl className="divide-y divide-border">
                {rows.map((row) => (
                    <div key={row.label} className="flex flex-col gap-1 px-4 py-3.5 sm:flex-row sm:items-center lg:px-5">
                        <dt className="text-sm text-muted-foreground sm:w-44">{row.label}</dt>
                        <dd className="min-w-0 flex-1 truncate text-sm font-medium">{row.value}</dd>
                    </div>
                ))}
            </dl>
            <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground lg:px-5">{t("v2.settings.accountReadonly")}</p>
        </section>
    )
}
