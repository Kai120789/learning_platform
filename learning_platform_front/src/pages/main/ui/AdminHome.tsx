import { Link } from "react-router-dom"
import { formatDistanceToNowStrict } from "date-fns"
import { ru } from "date-fns/locale"
import { AlertTriangle, ArrowRight, CalendarCheck2, GraduationCap, Info, OctagonAlert, Users, XCircle } from "lucide-react"
import { useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData } from "@/entities/user"
import { adminStats } from "@/shared/demo/extras"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PersonAvatar, PreviewNote, Section, Stat } from "@/shared/ui/ds"
import { StatusBadge } from "@/shared/ui/StatusBadge"
import { cn } from "@/shared/lib/utils"
import { greeting, todayLabel } from "./greeting"

const severityIcon = { warn: AlertTriangle, danger: OctagonAlert, info: Info }
const severityClass = {
    warn: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]",
    danger: "bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
    info: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
}

export function AdminHome() {
    const user = useAppSelector(getUserFullData)
    const max = Math.max(...adminStats.lessonsByDay)
    const today = (new Date().getDay() + 6) % 7

    return (
        <PageContainer>
            <PageHeader
                eyebrow={todayLabel()}
                title={<>{greeting()}, {user?.userInfo.name}</>}
                documentTitle="Обзор платформы"
                description={<>На платформе <span className="font-medium text-foreground">{adminStats.lessonsWeek} занятий</span> на этой неделе. {adminStats.issues.length} вопроса требуют решения.</>}
                actions={<PreviewNote />}
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat tone="brand" label="Учеников" value={adminStats.students} delta={adminStats.studentsDelta} icon={<Users />} />
                <Stat label="Репетиторов" value={adminStats.tutors} delta={adminStats.tutorsDelta} icon={<GraduationCap />} />
                <Stat label="Занятий за неделю" value={adminStats.lessonsWeek} delta={adminStats.lessonsDelta} icon={<CalendarCheck2 />} />
                <Stat label="Отмены" value={`${(adminStats.cancelRate * 100).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%`} hint="цель — ниже 5%" icon={<XCircle />} />
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px] [&>*]:min-w-0">
                <div className="space-y-6">
                    <Section title="Занятия по дням" eyebrow="эта неделя">
                        <div className="flex h-56 items-end gap-3" role="img" aria-label={`Занятия по дням недели: ${adminStats.days.map((d, i) => `${d} ${adminStats.lessonsByDay[i]}`).join(", ")}`}>
                            {adminStats.lessonsByDay.map((value, index) => (
                                <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                                    <span className="num text-xs text-muted-foreground">{value}</span>
                                    <div
                                        className={cn("w-full max-w-14 rounded-t-md transition-[height]", index === today ? "bg-primary" : "bg-primary/25")}
                                        style={{ height: `${(value / max) * 78}%` }}
                                    />
                                    <span className={cn("text-xs", index === today ? "font-semibold" : "text-muted-foreground")}>{adminStats.days[index]}</span>
                                </div>
                            ))}
                        </div>
                    </Section>

                    <Section title="Требует решения">
                        <ul className="space-y-2">
                            {adminStats.issues.map((issue) => {
                                const Icon = severityIcon[issue.severity]
                                return (
                                    <li key={issue.id} className="flex items-start gap-3 rounded-xl border border-border p-3.5">
                                        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", severityClass[issue.severity])} aria-hidden><Icon className="size-4" /></span>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium">{issue.title}</p>
                                            <p className="text-[13px] text-muted-foreground">{issue.owner}</p>
                                        </div>
                                        <Link to="/schedule" className={buttonVariants({ variant: "outline", size: "sm" })}>Разобрать</Link>
                                    </li>
                                )
                            })}
                        </ul>
                    </Section>
                </div>

                <aside className="space-y-6">
                    <Section title="Новые пользователи" action={<Link to="/admin/users" className="text-sm font-medium text-primary hover:underline">Все →</Link>}>
                        <ul className="space-y-3">
                            {adminStats.signups.map((signup, index) => (
                                <li key={index} className="flex items-center gap-3">
                                    <PersonAvatar name={signup.name} id={index + 3} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">{signup.name}</p>
                                        <p className="text-xs text-muted-foreground">{formatDistanceToNowStrict(new Date(signup.at), { locale: ru, addSuffix: true })}</p>
                                    </div>
                                    <StatusBadge tone={signup.role === "TUTOR" ? "info" : "muted"}>{signup.role === "TUTOR" ? "Репетитор" : "Ученик"}</StatusBadge>
                                </li>
                            ))}
                        </ul>
                    </Section>
                    <section className="rounded-xl bg-brand p-5 text-brand-foreground">
                        <p className="font-display text-xl font-semibold">Заявка репетитора</p>
                        <p className="mt-1 text-sm text-brand-foreground/80">Ольга Белова ждёт подтверждения профиля — геометрия, 5 лет опыта.</p>
                        <Link to="/admin/users?status=PENDING" className={buttonVariants({ variant: "outline", className: "mt-4 border-transparent" })}>
                            Проверить <ArrowRight className="size-4" />
                        </Link>
                    </section>
                </aside>
            </div>
        </PageContainer>
    )
}
