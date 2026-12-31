import type { MaterialData, MaterialFolderData, MaterialMediaKind } from "@/entities/material"
import type { MaterialItemAction } from "../ui/MaterialsItemMenu"

export type MaterialsViewMode = "list" | "grid"

export type MaterialBreadcrumb = {
    id: number
    title: string
}

export type MaterialsTarget =
    | { kind: "folder"; folder: MaterialFolderData }
    | { kind: "material"; file: MaterialData }

export type MaterialsSelection = {
    folders: Set<number>
    materials: Set<number>
}

export type MaterialsViewProps = {
    folders: MaterialFolderData[]
    files: MaterialData[]
    canEdit: boolean
    selection: MaterialsSelection
    selectionActive: boolean
    onOpenFolder: (folder: MaterialFolderData) => void
    onOpenFile: (file: MaterialData) => void
    onToggleSelect: (target: MaterialsTarget) => void
    onToggleAll: () => void
    onItemAction: (target: MaterialsTarget, action: MaterialItemAction) => void
}

export type UploadItem = {
    id: string
    file: File
    folderId: number | null
    status: "queued" | "uploading" | "done" | "error"
    controller: AbortController
    progress?: number
    tooLarge?: boolean
}

export type { MaterialMediaKind, MaterialItemAction }
