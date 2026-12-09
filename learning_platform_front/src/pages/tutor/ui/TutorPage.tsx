import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { TutorProfile } from "@/widgets/tutorProfile"
import { PageContainer } from "@/shared/ui/PageHeader"
import { EmptyState } from "@/shared/ui/States"

export default function TutorPage() {
    const { t } = useTranslation()
    const { tutorId } = useParams()
    const parsedId = Number(tutorId)

    return (
        <PageContainer>
            {Number.isFinite(parsedId) && parsedId > 0
                ? <TutorProfile tutorId={parsedId} />
                : <EmptyState title={t("tutors.notFound")} />}
        </PageContainer>
    )
}
