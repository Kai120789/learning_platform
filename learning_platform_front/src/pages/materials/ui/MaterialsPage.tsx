import { useTranslation } from "react-i18next"
import { MaterialsBrowser } from "@/widgets/materialsBrowser"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"

export default function MaterialsPage() {
    const { t } = useTranslation()

    return (
        <PageContainer>
            <PageHeader title={t("materials.title")} description={t("materials.subtitle")} />
            <MaterialsBrowser />
        </PageContainer>
    )
}
