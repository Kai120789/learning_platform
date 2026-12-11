/**
 * Converts a calendar-only date (such as birth_date) to "YYYY-MM-DD" using UTC
 * components so browser timezone offsets never shift the date by ±1 day.
 */
export function formatDateOnlyUTC(value?: Date | string | null): string {
    if (!value) return ""
    if (typeof value === "string") {
        const match = /^(\d{4}-\d{2}-\d{2})/.exec(value.trim())
        if (match) return match[1]
    }
    const date = value instanceof Date ? value : new Date(value)
    if (Number.isNaN(date.getTime())) return ""
    const year = date.getUTCFullYear()
    const month = String(date.getUTCMonth() + 1).padStart(2, "0")
    const day = String(date.getUTCDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
}

/**
 * Parses a "YYYY-MM-DD" input value into UTC midnight so JSON serialization
 * preserves the exact calendar date for date-only backend columns.
 */
export function parseDateOnlyToUTC(value: string): Date | undefined {
    const trimmed = value.trim()
    if (!trimmed) return undefined
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
    if (!match) return undefined
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const date = new Date(Date.UTC(year, month - 1, day))
    if (
        Number.isNaN(date.getTime())
        || date.getUTCFullYear() !== year
        || date.getUTCMonth() !== month - 1
        || date.getUTCDate() !== day
    ) {
        return undefined
    }
    return date
}
