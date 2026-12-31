import { fileSizeParts } from "@/shared/lib/fileSize"

export function formatFileSize(bytes: number): string {
    return fileSizeParts(bytes).total
}
