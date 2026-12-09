import { Download, FolderInput, Info, MoreHorizontal, Pencil, Trash2, UserPlus } from "lucide-react"
import { useTranslation } from "react-i18next"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/shared/ui/DropdownMenu"
import { cn } from "@/shared/lib/utils"

export type MaterialItemAction = "info" | "download" | "rename" | "move" | "delete" | "access"

type MaterialsItemMenuProps = {
    canEdit: boolean
    isFile?: boolean
    name: string
    onAction: (action: MaterialItemAction) => void
    className?: string
}

export function MaterialsItemMenu({ canEdit, isFile = false, name, onAction, className }: MaterialsItemMenuProps) {
    const { t } = useTranslation()
    const item = "h-9 cursor-pointer gap-2 text-sm"

    return (
        <div className={cn("shrink-0", className)} onClick={(event) => event.stopPropagation()}>
            <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                    aria-label={t("v2.materials.actionsFor", { name })}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                    <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 min-w-52 bg-background">
                    {isFile && (
                        <DropdownMenuItem className={item} onClick={() => onAction("download")}>
                            <Download className="size-4" />{t("materials.menu.download")}
                        </DropdownMenuItem>
                    )}
                    <DropdownMenuItem className={item} onClick={() => onAction("info")}>
                        <Info className="size-4" />{t("materials.menu.info")}
                    </DropdownMenuItem>
                    {canEdit && (
                        <>
                            <DropdownMenuItem className={item} onClick={() => onAction("access")}>
                                <UserPlus className="size-4" />{t("materials.menu.access")}
                            </DropdownMenuItem>
                            <DropdownMenuItem className={item} onClick={() => onAction("rename")}>
                                <Pencil className="size-4" />{t("materials.menu.rename")}
                            </DropdownMenuItem>
                            <DropdownMenuItem className={item} onClick={() => onAction("move")}>
                                <FolderInput className="size-4" />{t("v2.materials.moveTo")}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" className={item} onClick={() => onAction("delete")}>
                                <Trash2 className="size-4" />{t("materials.menu.delete")}
                            </DropdownMenuItem>
                        </>
                    )}
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}
