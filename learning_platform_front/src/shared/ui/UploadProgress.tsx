import { useTranslation } from "react-i18next"
import { FileAudio, FileImage, FileText, FileVideo, LoaderCircle, X } from "lucide-react"
import { fileSizeParts } from "@/shared/lib/fileSize"
import { Button } from "./button"

type Props = {
    file: File
    progress: number
    onCancel: () => void
    current?: number
    total?: number
}

export function UploadProgress({ file, progress, onCancel, current = 1, total = 1 }: Props) {
    const { t } = useTranslation()
    const saving = progress >= 1
    const percent = saving ? 100 : Math.min(99, Math.round(progress * 100))
    const transferred = t("fileUpload.size", fileSizeParts(file.size, progress))
    const Icon = file.type.startsWith("video/")
        ? FileVideo
        : file.type.startsWith("image/")
          ? FileImage
          : file.type.startsWith("audio/")
            ? FileAudio
            : FileText

    return (
        <div className="flex min-w-0 flex-1 items-center gap-3 text-sm">
            <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground sm:grid">
                <Icon className="size-[18px]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-medium" title={file.name}>
                        {file.name}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-accent-foreground tabular-nums">
                        {saving ? (
                            <>
                                <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
                                {t("fileUpload.saving")}
                            </>
                        ) : (
                            percent + "%"
                        )}
                    </span>
                </div>
                <div
                    role="progressbar"
                    aria-label={file.name}
                    aria-valuenow={percent}
                    aria-valuetext={saving ? t("fileUpload.saving") : transferred}
                    className="h-1.5 overflow-hidden rounded-full bg-muted"
                >
                    <div
                        className="h-full rounded-full bg-primary motion-safe:transition-[width]"
                        style={{ width: progress * 100 + "%" }}
                    />
                </div>
                <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted-foreground tabular-nums">
                    <span>{transferred}</span>
                    {total > 1 && <span>{t("fileUpload.number", { current, total })}</span>}
                </div>
            </div>
            {!saving && (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title={t("fileUpload.cancel")}
                    aria-label={t("fileUpload.cancel") + " " + file.name}
                    onClick={onCancel}
                >
                    <X />
                </Button>
            )}
        </div>
    )
}
