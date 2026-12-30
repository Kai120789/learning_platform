import { useTranslation } from "react-i18next"
import { Paperclip, X } from "lucide-react"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"

export function Attachments({
    ids,
    files,
    setFiles,
    setIDs,
}: {
    ids: string[]
    files: File[]
    setFiles: (files: File[]) => void
    setIDs: (ids: string[]) => void
}) {
    const { t } = useTranslation()
    const attachments = [
        ...ids.map((id, i) => ({
            name: t("practice.file") + " " + (i + 1),
            url: getMediaObjectUrl(id),
            remove: () => setIDs(ids.filter((x) => x !== id)),
        })),
        ...files.map((file, i) => ({
            name: file.name,
            url: null,
            remove: () => setFiles(files.filter((_, n) => n !== i)),
        })),
    ]
    return (
        <div className="space-y-2">
            {attachments.map(({ name, url, remove }, i) => (
                <div className="flex items-center gap-2 rounded-lg border px-3 py-1.5" key={i}>
                    <Paperclip className="size-4 shrink-0 text-muted-foreground" />
                    {url ? (
                        <a
                            className="truncate text-accent-foreground hover:underline"
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {name}
                        </a>
                    ) : (
                        <span className="truncate">{name}</span>
                    )}
                    <Button
                        className="ml-auto"
                        variant="ghost"
                        size="icon-xs"
                        type="button"
                        aria-label={t("practice.delete") + " " + name}
                        onClick={remove}
                    >
                        <X />
                    </Button>
                </div>
            ))}
            <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-muted-foreground hover:text-accent-foreground focus-within:ring">
                <Paperclip className="size-4" />
                {t("practice.attach")}
                <input
                    type="file"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                        setFiles(files.concat(Array.from(e.target.files ?? [])))
                        e.target.value = ""
                    }}
                />
            </label>
        </div>
    )
}
