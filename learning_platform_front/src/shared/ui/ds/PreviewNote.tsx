import { useTranslation } from "react-i18next"
import { FlaskConical } from "lucide-react"
import { cn } from "@/shared/lib/utils"

/** Marks sections whose data comes from local examples because the API is not ready yet. */
export function PreviewNote({ className }: { className?: string }) {
    const { t } = useTranslation()
    return (
        <p className={cn("inline-flex items-center gap-1.5 rounded-full bg-[var(--status-warn-bg)] px-3 py-1 text-xs font-medium text-[var(--status-warn-fg)]", className)}>
            <FlaskConical className="size-3.5" aria-hidden />{t("interface.common.sampleDataChangesOnlyAppearOn")}</p>
    )
}
