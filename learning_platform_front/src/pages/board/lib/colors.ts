export const colorPalettes = {
    standard: [
        "#111827", "#64748b", "#cbd5e1", "#ffffff", "#7c2d12", "#92400e",
        "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#0ea5e9",
        "#2563eb", "#4f46e5", "#a855f7", "#db2777", "#334155", "#475569",
    ],
    pastels: [
        "#111827", "#64748b", "#e2e8f0", "#ffffff", "#f5e6db", "#fef3c7",
        "#fecaca", "#fed7aa", "#fef08a", "#bbf7d0", "#99f6e4", "#bae6fd",
        "#bfdbfe", "#c7d2fe", "#e9d5ff", "#fbcfe8", "#e7e5e4", "#f1f5f9",
    ],
} as const

export type ColorPalette = keyof typeof colorPalettes

export type ColorPreferences = {
    palette: ColorPalette
    recent: string[]
    favorites: string[]
}

export const paletteKeys = Object.keys(colorPalettes) as ColorPalette[]
const defaultPreferences: ColorPreferences = { palette: "standard", recent: [], favorites: [] }

export function parseHex(value: string) {
    const hex = value.trim().replace(/^#/, "").toLowerCase()
    if (/^[0-9a-f]{6}$/.test(hex)) return `#${hex}`
    if (/^[0-9a-f]{3}$/.test(hex)) return `#${hex.split("").map(digit => digit + digit).join("")}`
    return null
}

function normalizeList(value: unknown): string[] {
    if (!Array.isArray(value)) return []
    const colors = value.flatMap(entry => {
        const color = typeof entry === "string" ? parseHex(entry) : null
        return color ? [color] : []
    })
    return [...new Set(colors)].slice(0, 6)
}

export function readColorPreferences(storageKey: string): ColorPreferences {
    try {
        const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null") as Partial<ColorPreferences> | null
        if (!saved) return defaultPreferences
        return {
            palette: saved.palette === "pastels" ? "pastels" : "standard",
            recent: normalizeList(saved.recent),
            favorites: normalizeList(saved.favorites),
        }
    } catch {
        return defaultPreferences
    }
}
