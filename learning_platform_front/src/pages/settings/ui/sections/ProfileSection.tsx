import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { format } from "date-fns"
import { Loader2 } from "lucide-react"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { updateUserInfo, type UserFullData } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { UserGenderEnum } from "@/shared/enums/user"
import { formatDateOnlyUTC, parseDateOnlyToUTC } from "@/shared/lib/dateOnly"
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/Avatar"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { RadioGroup, RadioGroupItem } from "@/shared/ui/RadioGroup"
import { Textarea } from "@/shared/ui/Textarea"

type Draft = {
    surname: string
    name: string
    patronymic: string
    city: string
    birthDate: string
    gender: UserGenderEnum
    about: string
}

function toDraft(userData: UserFullData): Draft {
    const info = userData.userInfo
    return {
        surname: info.surname ?? "",
        name: info.name ?? "",
        patronymic: info.patronymic ?? "",
        city: info.city ?? "",
        birthDate: formatDateOnlyUTC(info.birthDate),
        gender: info.gender ?? UserGenderEnum.UNKNOWN,
        about: info.about ?? "",
    }
}

export function ProfileSection({ userData }: { userData: UserFullData }) {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const initial = useMemo(() => toDraft(userData), [userData])
    const [draft, setDraft] = useState<Draft | null>(null)
    const current = draft ?? initial
    const [errors, setErrors] = useState<{ name?: string; surname?: string }>({})
    const [saving, setSaving] = useState(false)
    const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(initial)

    useEffect(() => {
        if (!dirty) return
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault()
        }
        window.addEventListener("beforeunload", onBeforeUnload)
        return () => window.removeEventListener("beforeunload", onBeforeUnload)
    }, [dirty])

    const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((prev) => ({ ...(prev ?? initial), [key]: value }))

    const save = async (event?: React.FormEvent) => {
        event?.preventDefault()
        const next: typeof errors = {}
        if (!current.name.trim()) next.name = t("v2.settings.required")
        if (!current.surname.trim()) next.surname = t("v2.settings.required")
        setErrors(next)
        if (Object.keys(next).length) return

        setSaving(true)
        const response = await dispatch(updateUserInfo({
            name: current.name.trim(),
            surname: current.surname.trim(),
            patronymic: current.patronymic.trim(),
            city: current.city.trim(),
            about: current.about,
            gender: current.gender,
            birth_date: parseDateOnlyToUTC(current.birthDate),
        }))
        setSaving(false)
        if (response.meta.requestStatus === "fulfilled") {
            setDraft(null)
            dispatch(notificationActions.addNotification({ message: t("settings.userUpdateSuccess"), type: "success" }))
        } else {
            dispatch(notificationActions.addNotification({ message: t("settings.userUpdateError"), type: "error" }))
        }
    }

    const initials = `${userData.userInfo.name?.[0] ?? ""}${userData.userInfo.surname?.[0] ?? ""}`

    return (
        <form onSubmit={save} className="space-y-5" noValidate>
            <section className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 lg:p-5">
                <Avatar className="size-16">
                    {userData.userInfo.avatar && <AvatarImage src={userData.userInfo.avatar} alt="" />}
                    <AvatarFallback className="text-lg">{initials}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{t("v2.settings.photo")}</p>
                    <p className="text-sm text-muted-foreground">{t("v2.settings.photoSoon")}</p>
                </div>
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-4 lg:p-5">
                <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-1.5">
                        <label htmlFor="surname" className="text-sm font-medium">{t("settings.surname")}</label>
                        <Input id="surname" autoComplete="family-name" value={current.surname} aria-invalid={Boolean(errors.surname)} onChange={(e) => set("surname", e.target.value)} />
                        {errors.surname && <p className="text-xs text-destructive">{errors.surname}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="name" className="text-sm font-medium">{t("settings.name")}</label>
                        <Input id="name" autoComplete="given-name" value={current.name} aria-invalid={Boolean(errors.name)} onChange={(e) => set("name", e.target.value)} />
                        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="patronymic" className="text-sm font-medium">
                            {t("settings.patronymic")} <span className="font-normal text-muted-foreground">({t("v2.common.optional")})</span>
                        </label>
                        <Input id="patronymic" autoComplete="additional-name" value={current.patronymic} onChange={(e) => set("patronymic", e.target.value)} />
                    </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                        <label htmlFor="city" className="text-sm font-medium">{t("profile.city")}</label>
                        <Input id="city" autoComplete="address-level2" value={current.city} onChange={(e) => set("city", e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="birth" className="text-sm font-medium">{t("settings.birthDate")}</label>
                        <Input id="birth" type="date" max={format(new Date(), "yyyy-MM-dd")} value={current.birthDate} onChange={(e) => set("birthDate", e.target.value)} />
                    </div>
                </div>
                <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">{t("settings.gender")}</legend>
                    <RadioGroup value={current.gender} onValueChange={(value) => set("gender", value as UserGenderEnum)} className="flex flex-wrap gap-5">
                        {[UserGenderEnum.MALE, UserGenderEnum.FEMALE, UserGenderEnum.UNKNOWN].map((value) => (
                            <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                                <RadioGroupItem value={value} id={`gender-${value}`} />
                                {t(`genders.${value}`)}
                            </label>
                        ))}
                    </RadioGroup>
                </fieldset>
                <div className="space-y-1.5">
                    <label htmlFor="about" className="text-sm font-medium">{t("profile.about")}</label>
                    <Textarea id="about" className="min-h-28" placeholder={t("v2.settings.aboutPlaceholder")} value={current.about} onChange={(e) => set("about", e.target.value)} />
                    <p className="text-xs text-muted-foreground">{t("v2.settings.aboutHint")}</p>
                </div>
            </section>

            {dirty && (
                <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-xl bg-foreground px-4 py-3 text-background shadow-xl sm:flex-row sm:items-center" role="status">
                    <span className="flex-1 text-sm font-medium">{t("v2.settings.unsaved")}</span>
                    <div className="flex gap-2">
                        <Button type="button" variant="ghost" className="text-background hover:bg-background/15 hover:text-background" onClick={() => { setDraft(null); setErrors({}) }}>
                            {t("v2.common.cancel")}
                        </Button>
                        <Button type="submit" disabled={saving} className="bg-background text-foreground hover:bg-background/90">
                            {saving && <Loader2 className="size-4 animate-spin" />}
                            {t("common.save")}
                        </Button>
                    </div>
                </div>
            )}
        </form>
    )
}
