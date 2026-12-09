import { getIntlLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { AlertTriangle, ClipboardCheck, Clock3, Star, Wallet } from "lucide-react"
import { getSampleAnalytics } from "@/shared/demo/extras"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PersonAvatar, PreviewNote, Section, Stat } from "@/shared/ui/ds"
import { cn } from "@/shared/lib/utils"

function HoursChart() {
    const { t } = useTranslation()
    const analytics = getSampleAnalytics(t)
    const max = Math.max(...analytics.hours)
    return (
        <div className="space-y-3">
            <div className="flex h-56 items-end gap-2 sm:gap-3" role="img" aria-label={t("interface.analytics.teachingHoursByWeek", { v1: analytics.weeks.map((w, i) => t("interface.analytics.hr", { v1: w, v2: analytics.hours[i] })).join(", ") })}>
                {analytics.hours.map((value, index) => {
                    const current = index === analytics.hours.length - 1
                    return (
                        <div key={index} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                            <span className="num text-[11px] text-muted-foreground">{value.toLocaleString(getIntlLocale())}</span>
                            <div className={cn("w-full rounded-t-lg", current ? "bg-primary" : "bg-primary/25")} style={{ height: `${(value / max) * 80}%` }} />
                            <span className={cn("text-[11px] whitespace-nowrap", current ? "font-semibold" : "text-muted-foreground")}>{analytics.weeks[index]}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function AttendanceLine() {
    const { t } = useTranslation()
    const analytics = getSampleAnalytics(t)
    const w = 560, h = 160, pad = 12
    const values = analytics.attendance
    const min = 0.8
    const points = values.map((v, i) => [pad + (i * (w - pad * 2)) / (values.length - 1), h - pad - ((v - min) / (1 - min)) * (h - pad * 2)] as const)
    const path = points.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ")
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="h-40 w-full" role="img" aria-label={t("interface.analytics.attendanceByWeek", { v1: values.map((v) => `${Math.round(v * 100)}%`).join(", ") })}>
            {[0.85, 0.9, 0.95].map((g) => {
                const y = h - pad - ((g - min) / (1 - min)) * (h - pad * 2)
                return <g key={g}><line x1={pad} x2={w - pad} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 4" /><text x={w - pad} y={y - 4} textAnchor="end" fontSize="10" fill="var(--muted-foreground)">{Math.round(g * 100)}%</text></g>
            })}
            <path d={`${path} L${points.at(-1)![0]},${h - pad} L${pad},${h - pad} Z`} fill="var(--primary)" opacity="0.08" />
            <path d={path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === points.length - 1 ? 5 : 3} fill={i === points.length - 1 ? "var(--primary)" : "var(--primary)"} stroke="var(--card)" strokeWidth="2" />)}
        </svg>
    )
}

export default function AnalyticsPage() {
    const { t } = useTranslation()
    const analytics = getSampleAnalytics(t)
    return (
        <PageContainer>
            <PageHeader title={t("interface.analytics.analytics")} description={t("interface.analytics.workloadAttendanceAndStudentPerformanceOver")} actions={<PreviewNote />} />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat tone="brand" label={t("interface.analytics.monthlyIncome")} value={t("interface.analytics.k", { v1: (analytics.revenue / 1000).toLocaleString(getIntlLocale(), { maximumFractionDigits: 1 }) })} delta={analytics.revenueDelta} icon={<Wallet />} />
                <Stat label={t("interface.analytics.hoursOverEightWeeks")} value={analytics.hours.reduce((a, b) => a + b, 0).toLocaleString(getIntlLocale())} icon={<Clock3 />} />
                <Stat label={t("interface.analytics.averageGrade")} value={analytics.avgScore.toLocaleString(getIntlLocale())} hint={t("interface.analytics.onAssignments")} icon={<Star />} />
                <Stat label={t("interface.analytics.submitOnTime")} value={`${Math.round(analytics.homeworkOnTime * 100)}%`} icon={<ClipboardCheck />} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
                <Section title={t("interface.analytics.teachingHours")} eyebrow={t("interface.analytics.byWeek")}><HoursChart /></Section>
                <Section title={t("interface.analytics.attendance")} eyebrow={t("interface.analytics.shareOfStudentsAttendingLessons")}><AttendanceLine /></Section>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
                <Section title={t("interface.analytics.topStudents")}>
                    <ol className="space-y-3">
                        {analytics.topStudents.map((student, index) => (
                            <li key={student.name} className="flex items-center gap-3">
                                <span className="num w-5 text-sm text-muted-foreground">{index + 1}</span>
                                <PersonAvatar name={student.name} id={index + 2} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="font-medium">{student.name}</p>
                                    <p className="text-xs text-muted-foreground">{student.group}{t("interface.analytics.attendance2")}{Math.round(student.attendance * 100)}%</p>
                                </div>
                                <span className="font-display text-2xl font-semibold tabular-nums">{student.score.toLocaleString(getIntlLocale())}</span>
                            </li>
                        ))}
                    </ol>
                </Section>
                <Section title={t("interface.analytics.needsSupport")}>
                    <ul className="space-y-2">
                        {analytics.atRisk.map((student, index) => (
                            <li key={student.name} className="flex items-center gap-3 rounded-xl bg-[var(--status-warn-bg)] p-3 text-[var(--status-warn-fg)]">
                                <PersonAvatar name={student.name} id={index + 7} size="sm" />
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold">{student.name}</p>
                                    <p className="text-xs opacity-85">{student.group} · {student.reason}</p>
                                </div>
                                <AlertTriangle className="size-4" aria-hidden />
                            </li>
                        ))}
                    </ul>
                </Section>
            </div>
        </PageContainer>
    )
}
