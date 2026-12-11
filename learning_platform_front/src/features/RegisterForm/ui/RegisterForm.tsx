import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useNavigate } from "react-router-dom"
import { format } from "date-fns"
import { Check, GraduationCap, Loader2, Presentation, X } from "lucide-react"
import { getRouteLogin, getRouteMain } from "@/app/router/routePaths"
import { useAppDispatch } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserData } from "@/entities/user"
import { UserGenderEnum, UserLanguageEnum } from "@/shared/enums/user"
import { parseDateOnlyToUTC } from "@/shared/lib/dateOnly"
import { cn } from "@/shared/lib/utils"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { Button } from "@/shared/ui/button"
import { Checkbox } from "@/shared/ui/Checkbox"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PasswordInput } from "@/shared/ui/PasswordInput"
import { RadioGroup, RadioGroupItem } from "@/shared/ui/RadioGroup"
import { Stepper } from "@/shared/ui/Stepper"
import { register } from "../api/register"
import { RegisterRoleEnum } from "../types/types"

type Errors = Partial<Record<"name" | "surname" | "email" | "password" | "confirm" | "agree" | "submit", string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function passwordChecks(password: string) {
    return {
        length: password.length >= 8,
        letter: /\p{L}/u.test(password),
        digit: /\d/.test(password),
    }
}

function Field({ id, label, error, hint, children }: { id: string; label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode }) {
    return (
        <div className="space-y-1.5">
            <label htmlFor={id} className="text-sm font-medium">{label}</label>
            {children}
            {error ? <p id={`${id}-error`} className="text-xs text-destructive" role="alert">{error}</p> : hint}
        </div>
    )
}

export function RegisterForm() {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const dispatch = useAppDispatch()
    useDocumentTitle(t("auth.register.title"))

    const [step, setStep] = useState(1)
    const [role, setRole] = useState<RegisterRoleEnum>(RegisterRoleEnum.STUDENT)
    const [language, setLanguage] = useState<UserLanguageEnum>(UserLanguageEnum.RU)
    const [surname, setSurname] = useState("")
    const [name, setName] = useState("")
    const [patronymic, setPatronymic] = useState("")
    const [birthDate, setBirthDate] = useState("")
    const [gender, setGender] = useState<UserGenderEnum>(UserGenderEnum.UNKNOWN)
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [agree, setAgree] = useState(false)
    const [errors, setErrors] = useState<Errors>({})
    const [submitting, setSubmitting] = useState(false)

    const steps = [
        { id: 1, label: t("v2.auth.stepRole") },
        { id: 2, label: t("v2.auth.stepData") },
        { id: 3, label: t("v2.auth.stepAccess") },
        { id: 4, label: t("v2.auth.stepCheck") },
    ]
    const checks = passwordChecks(password)

    const validateStep = (current: number): Errors => {
        const next: Errors = {}
        if (current === 2) {
            if (!surname.trim()) next.surname = t("v2.settings.required")
            if (!name.trim()) next.name = t("v2.settings.required")
        }
        if (current === 3) {
            if (!EMAIL_RE.test(email.trim())) next.email = t("v2.auth.badEmail")
            if (!checks.length || !checks.letter || !checks.digit) next.password = t("v2.auth.weakPassword")
            if (confirm !== password) next.confirm = t("v2.auth.passwordsDiffer")
        }
        if (current === 4 && !agree) next.agree = t("v2.auth.confirmRequired")
        return next
    }

    const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const stepErrors = validateStep(step)
        setErrors(stepErrors)
        if (Object.keys(stepErrors).length) return
        if (step < 4) {
            setStep(step + 1)
            return
        }

        setSubmitting(true)
        const response = await dispatch(register({
            name: name.trim(),
            surname: surname.trim(),
            patronymic: patronymic.trim(),
            role,
            email: email.trim(),
            password,
            gender,
            language,
            birth_date: parseDateOnlyToUTC(birthDate),
        }))
        if (response.meta.requestStatus !== "fulfilled") {
            setSubmitting(false)
            setErrors({ submit: t("v2.auth.registerFailed") })
            return
        }
        await dispatch(getUserData())
        setSubmitting(false)
        navigate(`${getRouteMain()}?welcome=1`, { replace: true })
    }

    const roleCard = (value: RegisterRoleEnum, icon: ReactNode, title: string, hint: string) => (
        <label
            className={cn(
                "relative flex cursor-pointer flex-col rounded-xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                role === value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/60",
            )}
        >
            <RadioGroupItem value={value} className="sr-only" />
            {role === value && <Check className="absolute top-3 right-3 size-4 text-primary" aria-hidden />}
            <span className="mb-3 text-primary">{icon}</span>
            <span className="font-semibold">{title}</span>
            <span className="mt-1 text-sm text-muted-foreground">{hint}</span>
        </label>
    )

    return (
        <div className="space-y-6">
            <form onSubmit={onSubmit} noValidate className="space-y-6">
                <div className="space-y-2">
                    <h1 className="font-display text-[28px] leading-tight font-semibold">{t("auth.register.title")}</h1>
                    <p className="text-muted-foreground">
                        {t("v2.auth.stepOf", { step, total: steps.length, label: steps[step - 1].label })}
                    </p>
                </div>
                <Stepper steps={steps} currentStep={step} onStepClick={(id) => { setErrors({}); setStep(id) }} />

                {step === 1 && (
                    <div className="space-y-5">
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">{t("auth.register.steps.whoAreYou")}</legend>
                            <RadioGroup value={role} onValueChange={(value) => setRole(value as RegisterRoleEnum)} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {roleCard(RegisterRoleEnum.STUDENT, <GraduationCap className="size-8" />, t("auth.register.steps.student"), t("auth.register.steps.studentHint"))}
                                {roleCard(RegisterRoleEnum.TUTOR, <Presentation className="size-8" />, t("auth.register.steps.tutor"), t("auth.register.steps.tutorHint"))}
                            </RadioGroup>
                        </fieldset>
                        <Field id="language" label={t("auth.register.steps.language")}>
                            <NativeSelect id="language" value={language} onChange={(e) => setLanguage(e.target.value as UserLanguageEnum)}>
                                {Object.values(UserLanguageEnum).map((item) => <option key={item} value={item}>{t(`languages.${item}`)}</option>)}
                            </NativeSelect>
                        </Field>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field id="surname" label={t("auth.register.steps.surname")} error={errors.surname}>
                                <Input id="surname" autoComplete="family-name" autoFocus value={surname} aria-invalid={Boolean(errors.surname)} onChange={(e) => setSurname(e.target.value)} />
                            </Field>
                            <Field id="name" label={t("auth.register.steps.name")} error={errors.name}>
                                <Input id="name" autoComplete="given-name" value={name} aria-invalid={Boolean(errors.name)} onChange={(e) => setName(e.target.value)} />
                            </Field>
                        </div>
                        <Field id="patronymic" label={<>{t("auth.register.steps.patronymic")} <span className="font-normal text-muted-foreground">({t("v2.common.optional")})</span></>}>
                            <Input id="patronymic" autoComplete="additional-name" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} />
                        </Field>
                        <Field id="birth" label={<>{t("auth.register.steps.birthDate")} <span className="font-normal text-muted-foreground">({t("v2.common.optional")})</span></>}>
                            <Input id="birth" type="date" autoComplete="bday" max={format(new Date(), "yyyy-MM-dd")} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
                        </Field>
                        <fieldset className="space-y-2">
                            <legend className="text-sm font-medium">{t("auth.register.steps.gender")}</legend>
                            <RadioGroup value={gender} onValueChange={(value) => setGender(value as UserGenderEnum)} className="flex flex-wrap gap-5">
                                {[UserGenderEnum.MALE, UserGenderEnum.FEMALE, UserGenderEnum.UNKNOWN].map((value) => (
                                    <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                                        <RadioGroupItem value={value} />
                                        {t(`genders.${value}`)}
                                    </label>
                                ))}
                            </RadioGroup>
                        </fieldset>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4">
                        <Field id="email" label={t("auth.register.steps.email")} error={errors.email}>
                            <Input id="email" type="email" inputMode="email" autoComplete="email" autoFocus value={email} aria-invalid={Boolean(errors.email)} onChange={(e) => setEmail(e.target.value)} />
                        </Field>
                        <Field
                            id="password"
                            label={t("auth.register.steps.password")}
                            error={errors.password}
                            hint={
                                <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-live="polite">
                                    {([["length", t("v2.auth.ruleLength")], ["letter", t("v2.auth.ruleLetter")], ["digit", t("v2.auth.ruleDigit")]] as const).map(([key, label]) => (
                                        <li key={key} className={cn("flex items-center gap-1", checks[key] ? "text-[var(--status-ok-fg)]" : "text-muted-foreground")}>
                                            {checks[key] ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                                            {label}
                                        </li>
                                    ))}
                                </ul>
                            }
                        >
                            <PasswordInput id="password" autoComplete="new-password" value={password} aria-invalid={Boolean(errors.password)} onChange={(e) => setPassword(e.target.value)} />
                        </Field>
                        <Field id="confirm" label={t("auth.register.steps.repeatPassword")} error={errors.confirm}>
                            <PasswordInput id="confirm" autoComplete="new-password" value={confirm} aria-invalid={Boolean(errors.confirm)} onChange={(e) => setConfirm(e.target.value)} />
                        </Field>
                    </div>
                )}

                {step === 4 && (
                    <div className="space-y-4">
                        <dl className="divide-y divide-border rounded-xl border border-border">
                            {[
                                [t("v2.auth.role"), t(role === RegisterRoleEnum.TUTOR ? "auth.register.steps.tutor" : "auth.register.steps.student"), 1],
                                [t("v2.auth.fullName"), [surname, name, patronymic].filter(Boolean).join(" "), 2],
                                [t("auth.register.steps.email"), email, 3],
                                [t("auth.register.steps.language"), t(`languages.${language}`), 1],
                            ].map(([label, value, target]) => (
                                <div key={String(label)} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                                    <dt className="w-28 shrink-0 text-muted-foreground">{label}</dt>
                                    <dd className="min-w-0 flex-1 truncate font-medium">{value}</dd>
                                    <button type="button" className="cursor-pointer text-sm text-primary hover:underline" onClick={() => setStep(Number(target))}>
                                        {t("common.edit")}
                                    </button>
                                </div>
                            ))}
                        </dl>
                        <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
                            <Checkbox checked={agree} onCheckedChange={(checked: boolean) => setAgree(checked)} aria-invalid={Boolean(errors.agree)} />
                            <span className="text-sm">
                                {t("auth.register.steps.confirmCorrect")}
                                <span className="block text-xs text-muted-foreground">{t("auth.register.steps.confirmHint")}</span>
                            </span>
                        </label>
                        {errors.agree && <p className="text-xs text-destructive" role="alert">{errors.agree}</p>}
                    </div>
                )}

                {errors.submit && <p className="rounded-lg bg-[var(--status-danger-bg)] px-3 py-2 text-sm text-[var(--status-danger-fg)]" role="alert">{errors.submit}</p>}

                <div className="flex gap-2">
                    {step > 1 && (
                        <Button type="button" variant="outline" size="lg" onClick={() => { setErrors({}); setStep(step - 1) }}>
                            {t("auth.register.back")}
                        </Button>
                    )}
                    <Button type="submit" size="lg" className="flex-1" disabled={submitting}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        {step < 4 ? t("auth.register.next") : t("v2.auth.createAccount")}
                    </Button>
                </div>

                <p className="text-center text-sm text-muted-foreground">
                    {t("auth.register.haveAccount")}{" "}
                    <Link to={getRouteLogin()} className="font-medium text-primary hover:underline">{t("auth.register.loginLink")}</Link>
                </p>
            </form>
        </div>
    )
}
