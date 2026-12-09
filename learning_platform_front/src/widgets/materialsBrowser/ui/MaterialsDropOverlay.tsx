import { Upload } from "lucide-react"
import { useTranslation } from "react-i18next"

export function MaterialsDropOverlay({ visible }: { visible: boolean }) {
    const { t } = useTranslation()
    if (!visible) return null

    return (
        <div role="status" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-3 rounded-xl border border-dashed border-primary/60 bg-accent/90 p-4 text-sm font-medium text-accent-foreground">
            <Upload className="size-5 shrink-0" aria-hidden />
            {t("materials.dropHere")}
        </div>
    )
}
