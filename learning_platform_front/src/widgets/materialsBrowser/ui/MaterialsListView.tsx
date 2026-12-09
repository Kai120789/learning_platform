import { Folder } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatFileSize, mimeToMediaKind } from "@/entities/material"
import { cn } from "@/shared/lib/utils"
import { Checkbox } from "@/shared/ui/Checkbox"
import { mediaIcons } from "../lib/mediaIcons"
import type { MaterialsViewProps } from "../model/types"
import { MaterialsItemMenu } from "./MaterialsItemMenu"

export function MaterialsListView({
    folders,
    files,
    canEdit,
    selection,
    onOpenFolder,
    onOpenFile,
    onToggleSelect,
    onToggleAll,
    onItemAction,
}: MaterialsViewProps) {
    const { t } = useTranslation()
    const total = folders.length + files.length
    const selectedCount = selection.folders.size + selection.materials.size
    const cols = canEdit
        ? "grid-cols-[1.5rem_minmax(0,1fr)_2.5rem] sm:grid-cols-[1.5rem_minmax(0,1fr)_7rem_2.5rem] md:grid-cols-[1.5rem_minmax(0,1fr)_7rem_6rem_2.5rem]"
        : "grid-cols-[minmax(0,1fr)_2.5rem] sm:grid-cols-[minmax(0,1fr)_7rem_2.5rem] md:grid-cols-[minmax(0,1fr)_7rem_6rem_2.5rem]"

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className={cn("grid items-center gap-3 border-b border-border bg-muted/40 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase", cols)}>
                {canEdit && (
                    <Checkbox
                        checked={total > 0 && selectedCount === total}
                        onCheckedChange={onToggleAll}
                        aria-label={t("v2.common.selectAll")}
                    />
                )}
                <span>{t("materials.name")}</span>
                <span className="hidden sm:block">{t("materials.type")}</span>
                <span className="hidden md:block">{t("materials.size")}</span>
                <span className="sr-only">{t("materials.menu.actions")}</span>
            </div>
            <ul className="divide-y divide-border">
                {folders.map((folder) => {
                    const checked = selection.folders.has(folder.id)
                    return (
                        <li key={`f-${folder.id}`} className={cn("grid items-center gap-3 px-4 py-1.5 transition-colors hover:bg-muted/50", cols, checked && "bg-primary/5")}>
                            {canEdit && (
                                <Checkbox
                                    checked={checked}
                                    onCheckedChange={() => onToggleSelect({ kind: "folder", folder })}
                                    aria-label={t("v2.common.selectItem", { name: folder.title })}
                                />
                            )}
                            <button
                                type="button"
                                onClick={() => onOpenFolder(folder)}
                                className="flex min-h-10 min-w-0 cursor-pointer items-center gap-3 text-left"
                            >
                                <Folder className="size-5 shrink-0 fill-foreground/70 text-foreground/70" strokeWidth={1} aria-hidden />
                                <span className="truncate font-medium" title={folder.title}>{folder.title}</span>
                            </button>
                            <span className="hidden text-sm text-muted-foreground sm:block">{t("v2.materials.folder")}</span>
                            <span className="hidden text-sm text-muted-foreground md:block">—</span>
                            <MaterialsItemMenu canEdit={canEdit} name={folder.title} onAction={(action) => onItemAction({ kind: "folder", folder }, action)} />
                        </li>
                    )
                })}
                {files.map((file) => {
                    const kind = mimeToMediaKind(file.mimeType)
                    const Icon = mediaIcons[kind]
                    const checked = selection.materials.has(file.id)
                    return (
                        <li key={`m-${file.id}`} className={cn("grid items-center gap-3 px-4 py-1.5 transition-colors hover:bg-muted/50", cols, checked && "bg-primary/5")}>
                            {canEdit && (
                                <Checkbox
                                    checked={checked}
                                    onCheckedChange={() => onToggleSelect({ kind: "material", file })}
                                    aria-label={t("v2.common.selectItem", { name: file.title })}
                                />
                            )}
                            <button
                                type="button"
                                onClick={() => onOpenFile(file)}
                                className="flex min-h-10 min-w-0 cursor-pointer items-center gap-3 text-left"
                            >
                                <Icon className="size-5 shrink-0 text-foreground/80" aria-hidden />
                                <span className="truncate font-medium" title={file.title}>{file.title}</span>
                            </button>
                            <span className="hidden text-sm text-muted-foreground sm:block">{t(`mediaType.${kind}`)}</span>
                            <span className="hidden text-sm text-muted-foreground tabular-nums md:block">{formatFileSize(file.size)}</span>
                            <MaterialsItemMenu canEdit={canEdit} isFile name={file.title} onAction={(action) => onItemAction({ kind: "material", file }, action)} />
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}
