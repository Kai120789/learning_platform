import { $api } from "@/app/providers/storeProvider/config/api"
import type { FoldersAndMaterialsResponse } from "@/entities/material"

export type FolderOption = { id: number; title: string }

/** Reads sub-folders without touching the store, so the browser list stays intact. */
export async function fetchFolders(folderId: number | null): Promise<FolderOption[]> {
    const response = await $api.get<FoldersAndMaterialsResponse>(
        `${import.meta.env.VITE_SERVER_ENDPOINT}/api/material/${folderId ?? 0}`,
    )
    return (response.data?.folders ?? []).map((folder) => ({ id: folder.id, title: folder.title }))
}

export function downloadFile(url: string, filename: string) {
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    link.rel = "noreferrer"
    link.target = "_blank"
    document.body.appendChild(link)
    link.click()
    link.remove()
}
