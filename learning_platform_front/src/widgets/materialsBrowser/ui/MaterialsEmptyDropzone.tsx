import { Upload } from "lucide-react"
import { useTranslation } from "react-i18next"
import { EmptyState } from "@/shared/ui/States"

type MaterialsEmptyDropzoneProps = {
    canUpload: boolean
}

export function MaterialsEmptyDropzone({ canUpload }: MaterialsEmptyDropzoneProps) {
    const { t } = useTranslation()
    return (
        <EmptyState compact
            icon={<Upload />}
            title={t("materials.emptyFolder")}
            description={canUpload ? t("materials.dropHint") : t("v2.materials.emptyStudent")}
        />
    )
}
