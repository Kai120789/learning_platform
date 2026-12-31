import { getIntlLocale } from "./dateLocale"

export function fileSizeParts(bytes: number, progress = 1) {
    const locale = getIntlLocale()
    const units = locale === "ru-RU" ? ["Б", "КБ", "МБ", "ГБ"] : ["B", "KB", "MB", "GB"]
    const unit = bytes >= 1024 ** 3 ? 3 : bytes >= 1024 ** 2 ? 2 : bytes >= 1024 ? 1 : 0
    const format = new Intl.NumberFormat(locale, { maximumFractionDigits: unit === 3 ? 2 : 1 })
    const size = bytes / 1024 ** unit
    return {
        sent: format.format(size * progress),
        total: format.format(size) + " " + units[unit],
    }
}
