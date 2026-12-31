import katex from "katex"

export const formulaPattern = /(\$\$[^$]+\$\$|\$[^$\n]+\$)/g

export function promptSummary(text: unknown, label: string) {
    return String(text ?? "").replace(formulaPattern, () => "⟨" + label + "⟩")
}

export function renderFormula(code: string) {
    const displayMode = code.startsWith("$$")
    try {
        const body = displayMode ? code.slice(2, -2) : code.slice(1, -1)
        const large =
            !displayMode && !body.includes("\\square") && /\\(?:frac|int|sum|prod|lim)(?![a-zA-Z])/.test(body)
        return katex.renderToString(large ? "\\displaystyle " + body : body, {
            displayMode,
            trust: false,
            maxSize: 10,
            maxExpand: 300,
            throwOnError: true,
        })
    } catch {
        return null
    }
}
