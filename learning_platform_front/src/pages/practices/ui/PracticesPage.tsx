import { getIntlLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { getSamplePractices } from "@/shared/demo/practices"
import { Badge } from "@/shared/ui/Badge"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/shared/ui/Card"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { PreviewNote } from "@/shared/ui/ds"
import { practiceStatusClass } from "@/shared/lib/statusStyles"

export default function PracticesPage() {
    const { t } = useTranslation()

    return (
        <PageContainer>
            <PageHeader title={t("practices.title")} description={t("practices.subtitle")} actions={<PreviewNote />} />
            <div className="grid auto-rows-fr gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {getSamplePractices(t).map((practice) => {
                    const score = practice.correctAnswersCount != null
                        ? Math.round((practice.correctAnswersCount / practice.exercisesCount) * 100)
                        : null

                    return (
                        <Card key={practice.id} size="sm" className="h-full">
                            <CardHeader className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="text-sm font-medium line-clamp-2 min-h-10">
                                        {practice.title}
                                    </CardTitle>
                                    <Badge
                                        variant="outline"
                                        className={`shrink-0 text-[10px] ${practiceStatusClass(practice.status)}`}
                                    >
                                        {t(`practiceStatus.${practice.status}`)}
                                    </Badge>
                                </div>
                                <CardDescription className="text-xs line-clamp-1">
                                    {practice.subjectTitle} · {practice.groupTitle}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="mt-auto space-y-1 text-xs">
                                <div>
                                    {t("practices.deadline")}: {new Date(practice.endTime).toLocaleDateString(getIntlLocale())}
                                </div>
                                <div>
                                    {t("practices.exercises", { count: practice.exercisesCount })}
                                </div>
                                <div className="min-h-4">
                                    {score != null ? t("practices.score", { score }) : "\u00A0"}
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>
        </PageContainer>
    )
}
