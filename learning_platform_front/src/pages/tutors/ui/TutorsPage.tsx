import { useTranslation } from "react-i18next"
import { TutorsCatalog } from "@/widgets/tutorsCatalog"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"

export default function TutorsPage() {
    const { t } = useTranslation()

    return (
        <PageContainer>
            <PageHeader title={t("tutors.title")} description={t("tutors.subtitle")} />
            <TutorsCatalog />
        </PageContainer>
    )
}
