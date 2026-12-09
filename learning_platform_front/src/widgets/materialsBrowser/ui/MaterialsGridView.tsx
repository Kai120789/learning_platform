import { Folder } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatFileSize, mimeToMediaKind } from "@/entities/material"
import { Checkbox } from "@/shared/ui/Checkbox"
import { cn } from "@/shared/lib/utils"
import { mediaIcons } from "../lib/mediaIcons"
import type { MaterialsViewProps } from "../model/types"
import { MaterialsItemMenu } from "./MaterialsItemMenu"

// Hover-only controls stay visible on touch screens and once a selection exists.
const revealClass = "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 [@media(pointer:coarse)]:opacity-100"

export function MaterialsGridView({
    folders,
    files,
    canEdit,
    selection,
    selectionActive,
    onOpenFolder,
    onOpenFile,
    onToggleSelect,
    onItemAction,
}: MaterialsViewProps) {
    const { t } = useTranslation()
    const tile = "group relative flex h-full flex-col items-center rounded-xl p-2 text-center transition-colors hover:bg-muted/60"
    const grid = "grid auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8"

    return (
        <div className="space-y-6">
            {folders.length > 0 && (
                <ul className={grid}>
                    {folders.map((folder) => {
                        const checked = selection.folders.has(folder.id)
                        return (
                            <li key={folder.id} className={cn(tile, checked && "bg-primary/10 ring-1 ring-primary/30")}>
                                {canEdit && (
                                    <div className={cn("absolute top-1.5 left-1.5 z-10", !selectionActive && !checked && revealClass)}>
                                        <Checkbox
                                            checked={checked}
                                            onCheckedChange={() => onToggleSelect({ kind: "folder", folder })}
                                            aria-label={t("v2.common.selectItem", { name: folder.title })}
                                        />
                                    </div>
                                )}
                                <MaterialsItemMenu
                                    canEdit={canEdit}
                                    name={folder.title}
                                    className={cn("absolute top-0.5 right-0.5 z-10", revealClass)}
                                    onAction={(action) => onItemAction({ kind: "folder", folder }, action)}
                                />
                                <button
                                    type="button"
                                    onClick={() => (selectionActive ? onToggleSelect({ kind: "folder", folder }) : onOpenFolder(folder))}
                                    className="flex w-full cursor-pointer flex-col items-center gap-1.5 pt-2"
                                >
                                    <Folder className="size-14 shrink-0 fill-foreground/70 text-foreground/70" strokeWidth={1} aria-hidden />
                                    <span className="line-clamp-2 w-full text-sm font-medium break-words" title={folder.title}>{folder.title}</span>
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
            {files.length > 0 && (
                <ul className={grid}>
                    {files.map((file) => {
                        const kind = mimeToMediaKind(file.mimeType)
                        const Icon = mediaIcons[kind]
                        const checked = selection.materials.has(file.id)
                        return (
                            <li key={file.id} className={cn(tile, checked && "bg-primary/10 ring-1 ring-primary/30")}>
                                {canEdit && (
                                    <div className={cn("absolute top-1.5 left-1.5 z-10", !selectionActive && !checked && revealClass)}>
                                        <Checkbox
                                            checked={checked}
                                            onCheckedChange={() => onToggleSelect({ kind: "material", file })}
                                            aria-label={t("v2.common.selectItem", { name: file.title })}
                                        />
                                    </div>
                                )}
                                <MaterialsItemMenu
                                    canEdit={canEdit}
                                    isFile
                                    name={file.title}
                                    className={cn("absolute top-0.5 right-0.5 z-10", revealClass)}
                                    onAction={(action) => onItemAction({ kind: "material", file }, action)}
                                />
                                <button
                                    type="button"
                                    onClick={() => (selectionActive ? onToggleSelect({ kind: "material", file }) : onOpenFile(file))}
                                    className="flex w-full cursor-pointer flex-col items-center gap-1.5 pt-2"
                                >
                                    <Icon className="size-12 shrink-0 text-foreground/75" strokeWidth={1.25} aria-hidden />
                                    <span className="line-clamp-2 w-full text-sm font-medium break-words" title={file.title}>{file.title}</span>
                                    <span className="text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                                </button>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}
