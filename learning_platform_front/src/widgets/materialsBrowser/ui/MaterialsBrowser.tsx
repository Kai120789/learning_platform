import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router-dom"
import { Download, FolderInput, FolderPlus, LayoutGrid, List, Search, Trash2, Upload, X } from "lucide-react"
import { materialLimitGB } from "@/shared/lib/uploadLimits"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import {
    createMaterials,
    deleteFolders,
    deleteMaterials,
    deleteOneFolder,
    deleteOneMaterial,
    getMaterialFiles,
    getMaterialFolders,
    loadMaterialsByFolder,
    mimeToMediaKind,
    moveFolders,
    moveMaterials,
    renameFolder,
    renameMaterial,
    type MaterialData,
    type MaterialFolderData,
    type MaterialMediaKind,
} from "@/entities/material"
import { useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { getMediaObjectUrl } from "@/shared/lib/mediaObjectUrl"
import { Button } from "@/shared/ui/button"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { SegmentedControl } from "@/shared/ui/SegmentedControl"
import { EmptyState, ErrorState, ListSkeleton } from "@/shared/ui/States"
import { useConfirm } from "@/shared/ui/confirmContext"
import type {
    MaterialBreadcrumb,
    MaterialItemAction,
    MaterialsSelection,
    MaterialsTarget,
    MaterialsViewMode,
    UploadItem,
} from "../model/types"
import {
    parseFolderIdParam,
    readStoredBreadcrumbs,
    readStoredViewMode,
    storeBreadcrumbs,
    storeViewMode,
} from "../lib/materialsNavigation"
import { downloadFile } from "../lib/fetchFolders"
import { CreateFolderDialog } from "./CreateFolderDialog"
import { MaterialsBreadcrumbs } from "./MaterialsBreadcrumbs"
import { MaterialsDropOverlay } from "./MaterialsDropOverlay"
import { MaterialsEmptyDropzone } from "./MaterialsEmptyDropzone"
import { MaterialsGridView } from "./MaterialsGridView"
import { MaterialsAccessDialog } from "./MaterialsAccessDialog"
import { MaterialsInfoDialog } from "./MaterialsInfoDialog"
import { MaterialsListView } from "./MaterialsListView"
import { MaterialsRenameDialog } from "./MaterialsRenameDialog"
import { MoveToDialog } from "./MoveToDialog"
import { UploadPanel } from "./UploadPanel"

type SortKey = "name" | "size" | "type"
type KindFilter = "" | MaterialMediaKind

const emptySelection = (): MaterialsSelection => ({ folders: new Set(), materials: new Set() })

export function MaterialsBrowser() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const confirm = useConfirm()
    const [searchParams, setSearchParams] = useSearchParams()
    const folders = useAppSelector(getMaterialFolders)
    const files = useAppSelector(getMaterialFiles)
    const canEdit = useCanEdit()

    const currentFolderId = useMemo(() => parseFolderIdParam(searchParams.get("folder")), [searchParams])
    const query = searchParams.get("q") ?? ""
    const kind = (searchParams.get("type") ?? "") as KindFilter
    const sort = (searchParams.get("sort") ?? "name") as SortKey

    const [breadcrumbs, setBreadcrumbs] = useState<MaterialBreadcrumb[]>(() => readStoredBreadcrumbs(currentFolderId))
    const [viewMode, setViewMode] = useState<MaterialsViewMode>(() => readStoredViewMode())
    const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading")
    const [createFolderOpen, setCreateFolderOpen] = useState(false)
    const [isDragging, setIsDragging] = useState(false)
    const [infoTarget, setInfoTarget] = useState<MaterialsTarget | null>(null)
    const [accessTarget, setAccessTarget] = useState<MaterialsTarget | null>(null)
    const [renameTarget, setRenameTarget] = useState<MaterialsTarget | null>(null)
    const [moveTargets, setMoveTargets] = useState<MaterialsTarget[] | null>(null)
    const [selection, setSelection] = useState<MaterialsSelection>(emptySelection)
    const [uploads, setUploads] = useState<UploadItem[]>([])
    const fileInputRef = useRef<HTMLInputElement>(null)
    const dragDepth = useRef(0)

    const load = useCallback(async () => {
        setLoadState("loading")
        const response = await dispatch(loadMaterialsByFolder(currentFolderId))
        setLoadState(response.meta.requestStatus === "fulfilled" ? "ready" : "error")
    }, [currentFolderId, dispatch])

    // Reset per-folder UI state while rendering (React's recommended pattern instead of an effect).
    const [shownFolderId, setShownFolderId] = useState(currentFolderId)
    if (shownFolderId !== currentFolderId) {
        setShownFolderId(currentFolderId)
        setBreadcrumbs(readStoredBreadcrumbs(currentFolderId))
        setSelection(emptySelection())
        setLoadState("loading")
    }

    useEffect(() => {
        let cancelled = false
        dispatch(loadMaterialsByFolder(currentFolderId)).then((response) => {
            if (!cancelled) setLoadState(response.meta.requestStatus === "fulfilled" ? "ready" : "error")
        })
        return () => {
            cancelled = true
        }
    }, [currentFolderId, dispatch])

    const updateParam = (key: string, value: string) => {
        const next = new URLSearchParams(searchParams)
        if (value) next.set(key, value)
        else next.delete(key)
        setSearchParams(next, { replace: true })
    }

    const navigateToFolder = (folderId: number | null, nextBreadcrumbs: MaterialBreadcrumb[]) => {
        setBreadcrumbs(nextBreadcrumbs)
        storeBreadcrumbs(nextBreadcrumbs)
        const params = new URLSearchParams()
        if (folderId != null) params.set("folder", String(folderId))
        setSearchParams(params)
    }

    const visibleFolders = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (kind) return []
        return folders
            .filter((folder) => folder.title.toLowerCase().includes(q))
            .sort((a, b) => a.title.localeCompare(b.title))
    }, [folders, kind, query])

    const visibleFiles = useMemo(() => {
        const q = query.trim().toLowerCase()
        return files
            .filter((file) => file.title.toLowerCase().includes(q))
            .filter((file) => !kind || mimeToMediaKind(file.mimeType) === kind)
            .sort((a, b) => {
                if (sort === "size") return b.size - a.size
                if (sort === "type") return a.mimeType.localeCompare(b.mimeType) || a.title.localeCompare(b.title)
                return a.title.localeCompare(b.title)
            })
    }, [files, kind, query, sort])

    const selectedCount = selection.folders.size + selection.materials.size
    const filtersActive = Boolean(query || kind)

    // ---------- upload ----------
    const runUpload = useCallback(async (item: UploadItem) => {
        if (item.tooLarge || item.controller.signal.aborted) return
        const update = (patch: Partial<UploadItem>) => {
            setUploads((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, ...patch } : entry)))
        }
        update({ status: "uploading", progress: 0 })
        const response = await dispatch(createMaterials({
            folderID: item.folderId ?? 0,
            files: [item.file],
            onProgress: (progress) => update({ progress }),
        }, { signal: item.controller.signal }))
        if (createMaterials.fulfilled.match(response)) update({ status: "done" })
        else update({ status: "error", tooLarge: response.meta.tooLarge })
    }, [dispatch])

    const uploadFiles = async (selected: File[]) => {
        if (selected.length === 0) return
        const batch: UploadItem[] = selected.map((file, index) => {
            const tooLarge = file.size > materialLimitGB * 1024 ** 3
            return {
                id: `${Date.now()}-${index}-${file.name}`,
                file,
                folderId: currentFolderId,
                tooLarge,
                controller: new AbortController(),
                status: tooLarge ? "error" : "queued",
            }
        })
        setUploads((prev) => [...prev.filter((item) => item.status !== "done"), ...batch])
        for (const item of batch) {
            await runUpload(item)
        }
    }

    const onFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(event.target.files ?? [])
        event.target.value = ""
        await uploadFiles(selected)
    }

    const onDragEnter = (event: React.DragEvent) => {
        if (!canEdit || !event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        dragDepth.current += 1
        setIsDragging(true)
    }
    const onDragLeave = (event: React.DragEvent) => {
        if (!canEdit) return
        event.preventDefault()
        dragDepth.current -= 1
        if (dragDepth.current <= 0) {
            dragDepth.current = 0
            setIsDragging(false)
        }
    }
    const onDragOver = (event: React.DragEvent) => {
        if (!canEdit) return
        event.preventDefault()
        event.dataTransfer.dropEffect = "copy"
    }
    const onDrop = async (event: React.DragEvent) => {
        if (!canEdit) return
        event.preventDefault()
        dragDepth.current = 0
        setIsDragging(false)
        await uploadFiles(Array.from(event.dataTransfer.files))
    }

    // ---------- selection ----------
    const onToggleSelect = (target: MaterialsTarget) => {
        setSelection((prev) => {
            const next = { folders: new Set(prev.folders), materials: new Set(prev.materials) }
            const set = target.kind === "folder" ? next.folders : next.materials
            const id = target.kind === "folder" ? target.folder.id : target.file.id
            if (set.has(id)) set.delete(id)
            else set.add(id)
            return next
        })
    }

    const onToggleAll = () => {
        const total = visibleFolders.length + visibleFiles.length
        setSelection(selectedCount === total
            ? emptySelection()
            : { folders: new Set(visibleFolders.map((f) => f.id)), materials: new Set(visibleFiles.map((f) => f.id)) })
    }

    const selectedTargets = (): MaterialsTarget[] => [
        ...folders.filter((folder) => selection.folders.has(folder.id)).map((folder) => ({ kind: "folder" as const, folder })),
        ...files.filter((file) => selection.materials.has(file.id)).map((file) => ({ kind: "material" as const, file })),
    ]

    // ---------- actions ----------
    const fileUrl = (file: MaterialData) => {
        const url = getMediaObjectUrl(file.mediaObjectId)
        if (!url) dispatch(notificationActions.addNotification({ type: "error", message: t("v2.materials.missingLink") }))
        return url
    }
    const download = (file: MaterialData) => {
        const url = fileUrl(file)
        if (url) downloadFile(url, file.title)
    }

    const deleteTargets = async (targets: MaterialsTarget[]) => {
        const folderTargets = targets.filter((item): item is { kind: "folder"; folder: MaterialFolderData } => item.kind === "folder")
        const fileTargets = targets.filter((item): item is { kind: "material"; file: MaterialData } => item.kind === "material")
        const single = targets.length === 1
            ? (targets[0].kind === "folder" ? targets[0].folder.title : targets[0].file.title)
            : null

        const ok = await confirm({
            title: single
                ? (folderTargets.length ? t("v2.materials.deleteFolderTitle", { name: single }) : t("v2.materials.deleteFileTitle", { name: single }))
                : t("v2.materials.deleteManyTitle", { count: targets.length }),
            description: folderTargets.length ? t("v2.materials.deleteFolderText") : t("v2.materials.deleteFileText"),
            confirmText: single ? t("materials.menu.delete") : t("v2.materials.deleteMany", { count: targets.length }),
            tone: "danger",
        })
        if (!ok) return

        const folderIds = folderTargets.map((item) => item.folder.id)
        const materialIds = fileTargets.map((item) => item.file.id)
        const results = await Promise.all([
            folderIds.length === 1 ? dispatch(deleteOneFolder(folderIds[0])) : folderIds.length > 1 ? dispatch(deleteFolders(folderIds)) : null,
            materialIds.length === 1 ? dispatch(deleteOneMaterial(materialIds[0])) : materialIds.length > 1 ? dispatch(deleteMaterials(materialIds)) : null,
        ])
        const failed = results.some((result) => result != null && result.meta.requestStatus !== "fulfilled")
        setSelection(emptySelection())
        dispatch(notificationActions.addNotification({
            message: t(failed ? "materials.deleteError" : "materials.deleteSuccess"),
            type: failed ? "error" : "success",
        }))
    }

    const moveTo = async (targetFolderId: number | null) => {
        const targets = moveTargets ?? []
        const folderIds = targets.filter((item) => item.kind === "folder").map((item) => (item as { folder: MaterialFolderData }).folder.id)
        const materialIds = targets.filter((item) => item.kind === "material").map((item) => (item as { file: MaterialData }).file.id)
        const results = await Promise.all([
            folderIds.length ? dispatch(moveFolders({ folder_ids: folderIds, parent_folder_id: targetFolderId })) : null,
            materialIds.length ? dispatch(moveMaterials({ material_ids: materialIds, folder_id: targetFolderId })) : null,
        ])
        const failed = results.some((result) => result != null && result.meta.requestStatus !== "fulfilled")
        dispatch(notificationActions.addNotification({
            message: t(failed ? "materials.moveError" : "materials.moveSuccess"),
            type: failed ? "error" : "success",
        }))
        if (!failed) setSelection(emptySelection())
        return !failed
    }

    const onItemAction = (target: MaterialsTarget, action: MaterialItemAction) => {
        if (action === "info") setInfoTarget(target)
        if (action === "download" && target.kind === "material") download(target.file)
        if (action === "access") setAccessTarget(target)
        if (action === "rename") setRenameTarget(target)
        if (action === "move") setMoveTargets([target])
        if (action === "delete") void deleteTargets([target])
    }

    const onRenameSubmit = async (title: string) => {
        if (!renameTarget) return
        const response = renameTarget.kind === "folder"
            ? await dispatch(renameFolder({ folderID: renameTarget.folder.id, title }))
            : await dispatch(renameMaterial({ materialID: renameTarget.file.id, title }))
        const ok = response.meta.requestStatus === "fulfilled"
        if (ok) setRenameTarget(null)
        dispatch(notificationActions.addNotification({ message: t(ok ? "materials.renameSuccess" : "materials.renameError"), type: ok ? "success" : "error" }))
    }

    const isEmptyFolder = loadState === "ready" && folders.length === 0 && files.length === 0
    const viewProps = {
        folders: visibleFolders,
        files: visibleFiles,
        canEdit,
        selection,
        selectionActive: selectedCount > 0,
        onOpenFolder: (folder: MaterialFolderData) => navigateToFolder(folder.id, [...breadcrumbs, { id: folder.id, title: folder.title }]),
        onOpenFile: (file: MaterialData) => {
            const url = fileUrl(file)
            if (url) window.open(url, "_blank", "noreferrer")
        },
        onToggleSelect,
        onToggleAll,
        onItemAction,
    }

    const moveLabel = moveTargets
        ? moveTargets.length === 1
            ? (moveTargets[0].kind === "folder" ? moveTargets[0].folder.title : moveTargets[0].file.title)
            : t("v2.materials.itemsCount", { count: moveTargets.length })
        : ""

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <MaterialsBreadcrumbs
                    breadcrumbs={breadcrumbs}
                    currentFolderId={currentFolderId}
                    onNavigate={(folderId, index) => navigateToFolder(folderId, index < 0 ? [] : breadcrumbs.slice(0, index + 1))}
                />
                {canEdit && (
                    <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
                        <span className="mr-1 text-xs text-muted-foreground max-sm:w-full">
                            {t("v2.materials.fileLimit", { max: materialLimitGB })}
                        </span>
                        <Button variant="outline" onClick={() => setCreateFolderOpen(true)}>
                            <FolderPlus className="size-4" />{t("materials.createFolder")}
                        </Button>
                        <Button onClick={() => fileInputRef.current?.click()}>
                            <Upload className="size-4" />{t("materials.upload")}
                        </Button>
                        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={onFilesSelected} tabIndex={-1} aria-hidden />
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="relative sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input
                        type="search"
                        className="pl-9"
                        placeholder={t("v2.materials.search")}
                        aria-label={t("v2.materials.search")}
                        value={query}
                        onChange={(event) => updateParam("q", event.target.value)}
                    />
                </div>
                <NativeSelect aria-label={t("materials.type")} containerClassName="sm:w-40" value={kind} onChange={(event) => updateParam("type", event.target.value)}>
                    <option value="">{t("v2.materials.allTypes")}</option>
                    <option value="DOCUMENT">{t("mediaType.DOCUMENT")}</option>
                    <option value="IMAGE">{t("mediaType.IMAGE")}</option>
                    <option value="VIDEO">{t("mediaType.VIDEO")}</option>
                </NativeSelect>
                <NativeSelect aria-label={t("v2.materials.sort")} containerClassName="sm:w-44" value={sort} onChange={(event) => updateParam("sort", event.target.value === "name" ? "" : event.target.value)}>
                    <option value="name">{t("v2.materials.sortName")}</option>
                    <option value="size">{t("v2.materials.sortSize")}</option>
                    <option value="type">{t("v2.materials.sortType")}</option>
                </NativeSelect>
                <SegmentedControl<MaterialsViewMode>
                    className="sm:ml-auto"
                    ariaLabel={t("v2.materials.view")}
                    value={viewMode}
                    onChange={(mode) => {
                        setViewMode(mode)
                        storeViewMode(mode)
                    }}
                    options={[
                        { value: "list", label: t("materials.viewList"), icon: List },
                        { value: "grid", label: t("materials.viewGrid"), icon: LayoutGrid },
                    ]}
                />
            </div>

            <UploadPanel
                items={uploads}
                onRetry={(id) => {
                    const item = uploads.find((entry) => entry.id === id)
                    if (item) void runUpload(item)
                }}
                onCancel={(item) => {
                    item.controller.abort()
                    setUploads((prev) => prev.filter((entry) => entry.id !== item.id))
                }}
                onClear={() => setUploads([])}
            />

            <div className="relative min-h-56" onDragEnter={onDragEnter} onDragLeave={onDragLeave} onDragOver={onDragOver} onDrop={onDrop}>
                <div className={isDragging ? "opacity-0" : "opacity-100"}>
                    {loadState === "loading" && folders.length === 0 && files.length === 0 ? (
                        <ListSkeleton rows={5} />
                    ) : loadState === "error" ? (
                        <ErrorState onRetry={load} />
                    ) : isEmptyFolder ? (
                        <MaterialsEmptyDropzone canUpload={canEdit} />
                    ) : visibleFolders.length + visibleFiles.length === 0 ? (
                        <EmptyState
                            compact
                            title={t("v2.materials.nothingFound")}
                            action={filtersActive ? <Button variant="outline" onClick={() => setSearchParams(currentFolderId ? { folder: String(currentFolderId) } : {}, { replace: true })}>{t("v2.schedule.resetFilters")}</Button> : undefined}
                        />
                    ) : viewMode === "list" ? (
                        <MaterialsListView {...viewProps} />
                    ) : (
                        <MaterialsGridView {...viewProps} />
                    )}
                </div>
                {canEdit && <MaterialsDropOverlay visible={isDragging} />}
            </div>

            {selectedCount > 0 && (
                <div
                    role="toolbar"
                    aria-label={t("v2.materials.bulkActions")}
                    className="fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-1 rounded-xl bg-foreground px-2 py-1.5 text-background shadow-xl"
                >
                    <span className="px-2 text-sm font-semibold">{t("v2.common.selectedN", { count: selectedCount })}</span>
                    <Button variant="ghost" className="text-background hover:bg-background/15 hover:text-background" onClick={() => setMoveTargets(selectedTargets())}>
                        <FolderInput className="size-4" />{t("v2.materials.move")}
                    </Button>
                    {selection.folders.size === 0 && (
                        <Button
                            variant="ghost"
                            className="text-background hover:bg-background/15 hover:text-background"
                            onClick={() => files.filter((file) => selection.materials.has(file.id)).forEach(download)}
                        >
                            <Download className="size-4" />{t("materials.menu.download")}
                        </Button>
                    )}
                    <Button variant="ghost" className="text-red-300 hover:bg-background/15 hover:text-red-200" onClick={() => void deleteTargets(selectedTargets())}>
                        <Trash2 className="size-4" />{t("materials.menu.delete")}
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-background hover:bg-background/15 hover:text-background"
                        onClick={() => setSelection(emptySelection())}
                        aria-label={t("v2.common.clearSelection")}
                    >
                        <X className="size-4" />
                    </Button>
                </div>
            )}

            {canEdit && <CreateFolderDialog open={createFolderOpen} onOpenChange={setCreateFolderOpen} parentFolderId={currentFolderId} />}
            <MaterialsInfoDialog open={infoTarget != null} onOpenChange={(open) => { if (!open) setInfoTarget(null) }} target={infoTarget} />
            <MaterialsAccessDialog open={accessTarget != null} onOpenChange={(open) => { if (!open) setAccessTarget(null) }} target={accessTarget} />
            {renameTarget && <MaterialsRenameDialog
                open
                onOpenChange={(open) => { if (!open) setRenameTarget(null) }}
                initialTitle={renameTarget?.kind === "folder" ? renameTarget.folder.title : renameTarget?.file.title ?? ""}
                onSubmit={onRenameSubmit}
            />}
            {moveTargets !== null && <MoveToDialog
                open
                onOpenChange={(open) => { if (!open) setMoveTargets(null) }}
                itemsLabel={moveLabel}
                currentFolderId={currentFolderId}
                excludedFolderIds={(moveTargets ?? []).filter((item) => item.kind === "folder").map((item) => (item as { folder: MaterialFolderData }).folder.id)}
                onConfirm={moveTo}
            />}
        </div>
    )
}
