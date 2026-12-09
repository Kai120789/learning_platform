import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { ChevronRight, Folder, Loader2 } from "lucide-react"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { cn } from "@/shared/lib/utils"
import { fetchFolders, type FolderOption } from "../lib/fetchFolders"

type MoveToDialogProps = {
    open: boolean
    onOpenChange: (open: boolean) => void
    itemsLabel: string
    currentFolderId: number | null
    excludedFolderIds: number[]
    onConfirm: (targetFolderId: number | null) => Promise<boolean>
}

export function MoveToDialog({ open, onOpenChange, itemsLabel, currentFolderId, excludedFolderIds, onConfirm }: MoveToDialogProps) {
    const { t } = useTranslation()
    const [path, setPath] = useState<FolderOption[]>([])
    const [folders, setFolders] = useState<FolderOption[]>([])
    const [state, setState] = useState<"loading" | "ready" | "error">("loading")
    const [submitting, setSubmitting] = useState(false)
    const location = path.length ? path[path.length - 1].id : null
    const excludedKey = excludedFolderIds.join(",")

    const goTo = (next: FolderOption[]) => {
        setState("loading")
        setPath(next)
    }

    useEffect(() => {
        if (!open) return
        let cancelled = false
        fetchFolders(location)
            .then((list) => {
                if (cancelled) return
                const excluded = new Set(excludedKey.split(",").filter(Boolean).map(Number))
                setFolders(list.filter((folder) => !excluded.has(folder.id)))
                setState("ready")
            })
            .catch(() => {
                if (!cancelled) setState("error")
            })
        return () => {
            cancelled = true
        }
    }, [excludedKey, location, open])

    const isSameFolder = location === currentFolderId
    const targetName = path.length ? path[path.length - 1].title : t("materials.root")

    const submit = async () => {
        setSubmitting(true)
        const ok = await onConfirm(location)
        setSubmitting(false)
        if (ok) onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-5 sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="pr-8 text-left text-lg">{t("v2.materials.moveTo")}</DialogTitle>
                    <DialogDescription className="text-left">{itemsLabel}</DialogDescription>
                </DialogHeader>

                <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label={t("v2.materials.path")}>
                    <button type="button" className="cursor-pointer rounded px-1 hover:bg-muted" onClick={() => goTo([])}>
                        {t("materials.root")}
                    </button>
                    {path.map((folder, index) => (
                        <span key={folder.id} className="flex items-center gap-1">
                            <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                            <button
                                type="button"
                                className={cn("cursor-pointer rounded px-1 hover:bg-muted", index === path.length - 1 && "font-semibold")}
                                onClick={() => goTo(path.slice(0, index + 1))}
                            >
                                {folder.title}
                            </button>
                        </span>
                    ))}
                </nav>

                <div className="h-64 overflow-y-auto rounded-lg border border-border">
                    {state === "loading" ? (
                        <div className="flex h-full items-center justify-center"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
                    ) : state === "error" ? (
                        <p className="p-4 text-sm text-destructive">{t("v2.state.errorTitle")}</p>
                    ) : folders.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground">{t("v2.materials.noSubfolders")}</p>
                    ) : (
                        <ul>
                            {folders.map((folder) => (
                                <li key={folder.id}>
                                    <button
                                        type="button"
                                        onClick={() => goTo([...path, folder])}
                                        className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-sm hover:bg-muted"
                                    >
                                        <Folder className="size-4 shrink-0 fill-foreground/60 text-foreground/60" strokeWidth={1} aria-hidden />
                                        <span className="flex-1 truncate">{folder.title}</span>
                                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <p className="text-sm text-muted-foreground">
                    {isSameFolder ? t("v2.materials.alreadyHere") : t("v2.materials.moveTarget", { folder: targetName })}
                </p>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>{t("v2.common.cancel")}</Button>
                    <Button disabled={isSameFolder || submitting} onClick={submit}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        {t("v2.materials.moveHere")}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
