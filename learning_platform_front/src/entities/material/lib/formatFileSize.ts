import { getIntlLocale } from "@/shared/lib/dateLocale"

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    const format = new Intl.NumberFormat(getIntlLocale(), {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
    })
    if (bytes < 1024 ** 2) return `${format.format(bytes / 1024)} KB`
    if (bytes < 1024 ** 3) return `${format.format(bytes / 1024 ** 2)} MB`
    return `${format.format(bytes / 1024 ** 3)} GB`
}
