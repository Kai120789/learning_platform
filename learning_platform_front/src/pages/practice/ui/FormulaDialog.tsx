import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { ArrowLeft, ArrowRight, Delete, Redo2, Trash2, Undo2 } from "lucide-react"
import { MathfieldElement } from "mathlive"
import "mathlive/fonts.css"
import { Button } from "@/shared/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/shared/ui/Dialog"
import { cn } from "@/shared/lib/utils"
import { MathText } from "./Formula"
import { renderFormula } from "./math"

MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

// #? is an empty cell. #@ wraps the selected expression or the preceding operand.
const layouts = {
    basic: [
        "\\frac{#?}{#?}",
        "#@^{#?}",
        "\\sqrt{#?}",
        "\\sqrt[#?]{#?}",
        "#@^2",
        "#@_{#?}",
        "\\left(#?\\right)",
        "\\left|#?\\right|",
        "x",
        "y",
        "z",
        "\\pi",
        "\\cdot",
        "\\pm",
        "\\%",
        "\\infty",
    ],
    functions: [
        "\\sin(#?)",
        "\\cos(#?)",
        "\\tan(#?)",
        "\\cot(#?)",
        "\\log_{#?}(#?)",
        "\\ln(#?)",
        "e^{#?}",
        "#@!",
        "\\sum_{#?}^{#?}#?",
        "\\prod_{#?}^{#?}#?",
        "\\int_{#?}^{#?}#?",
        "\\lim_{#?\\to #?}#?",
        "\\vec{#?}",
        "\\overline{#?}",
        "#@^{\\prime}",
        "#@^{\\circ}",
    ],
    signs: [
        "=",
        "\\ne",
        "\\approx",
        "\\equiv",
        "<",
        ">",
        "\\le",
        "\\ge",
        "\\in",
        "\\notin",
        "\\cup",
        "\\cap",
        "\\cdot",
        "\\Rightarrow",
        "\\perp",
        "\\parallel",
    ],
    letters: "a b c d e f g h i j k l m n o p q r s t u v w x y z".split(" "),
    greek: "\\alpha \\beta \\gamma \\delta \\varepsilon \\theta \\lambda \\mu \\pi \\rho \\sigma \\varphi \\omega \\Delta \\Sigma \\Omega \\kappa \\eta \\zeta \\nu \\xi \\tau \\psi \\chi \\Gamma \\Pi \\Phi \\Psi".split(
        " ",
    ),
}
const pad = ["7", "8", "9", "\\div", "4", "5", "6", "\\times", "1", "2", "3", "-", "0", ".", "=", "+"]
const tools = [
    ["undo", Undo2],
    ["redo", Redo2],
    ["moveToPreviousChar", ArrowLeft],
    ["moveToNextChar", ArrowRight],
    ["deleteBackward", Delete],
] as const

type Props = {
    code: string
    save: (latex: string) => void
    close: () => void
    restoreFocus: () => void
}

export default function FormulaDialog({ code, save, close, restoreFocus }: Props) {
    const { t, i18n } = useTranslation()
    const [page, setPage] = useState<keyof typeof layouts>("basic")
    const [error, setError] = useState("")
    const field = useRef<MathfieldElement | null>(null)
    const label = t("exercise.formula")
    const alphabet = page === "letters" || page === "greek"
    const language = i18n.language
    const mount = useCallback(
        (host: HTMLDivElement | null) => {
            if (!host) return
            MathfieldElement.locale = language
            const input = new MathfieldElement({
                mathVirtualKeyboardPolicy: "manual",
                popoverPolicy: "off",
                placeholderSymbol: "◻",
            })
            input.setAttribute("aria-label", label)
            input.setAttribute("inputmode", "none")
            input.className = cn(
                "my-auto block w-full min-w-0 shrink-0 border-0 bg-transparent text-[24px] text-foreground outline-none sm:text-[28px]",
                "data-[cell]:[--selection-background-color:transparent] data-[cell]:[--selection-color:var(--accent-foreground)]",
            )
            host.append(input)
            input.menuItems = []
            input.smartFence = false
            input.smartMode = false
            const n = code.startsWith("$$") ? 2 : 1
            input.value = code.slice(n, -n)
            input.addEventListener("input", () => setError(""))
            // A nested placeholder's selection rectangle can drift away from its glyph.
            input.addEventListener("selection-change", () => {
                input.toggleAttribute(
                    "data-cell",
                    !input.selectionIsCollapsed && input.getValue(input.selection) === "\\placeholder{}",
                )
            })
            input.addEventListener(
                "keydown",
                (event) => {
                    if (event.key === "\\" || event.key === "$" || event.key === "Enter")
                        event.preventDefault()
                    if (event.key === "Enter") event.stopPropagation()
                },
                true,
            )
            field.current = input
            return () => {
                input.remove()
                field.current = null
            }
        },
        [code, language, label],
    )

    function commit() {
        const input = field.current!
        const value = input.value.trim()
        if (!value || value.includes("\\placeholder") || /\{\s*\}/.test(value)) {
            setError("math.incomplete")
            input.focus()
            return
        }
        if (input.errors.length || /[$\n]|___/.test(value) || !renderFormula("$" + value + "$")) {
            setError("exercise.invalidMath")
            return
        }
        save(value)
    }

    function key(value: string, operator = false) {
        const icon = value.startsWith("\\lim")
            ? "\\lim_{x\\to a}"
            : value.replaceAll("#@", "x").replaceAll("#?", "\\square ")
        return (
            <button
                type="button"
                key={value}
                className={cn(
                    "flex h-10 min-w-0 cursor-pointer items-center justify-center rounded-lg border bg-card text-base shadow-sm hover:border-primary/50 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:bg-muted sm:h-12",
                    operator && "border-transparent bg-accent text-accent-foreground hover:bg-primary/15",
                    icon.length > 14 && "text-sm",
                )}
                onClick={() => {
                    const input = field.current!
                    input.focus()
                    input.insert(value, { format: "latex", selectionMode: "placeholder" })
                }}
            >
                <MathText text={"$" + icon + "$"} />
            </button>
        )
    }

    return (
        <Dialog
            open
            onOpenChange={(open) => {
                if (!open) close()
            }}
        >
            <DialogContent
                className="flex max-h-[96dvh] min-w-0 flex-col gap-3 overflow-hidden p-3 sm:max-w-[660px] sm:gap-4 sm:p-5 max-sm:max-w-[calc(100%-1rem)]"
                onOpenAutoFocus={(e) => {
                    e.preventDefault()
                    field.current?.focus()
                }}
                onCloseAutoFocus={(e) => {
                    e.preventDefault()
                    restoreFocus()
                }}
            >
                <DialogHeader>
                    <DialogTitle>{code ? t("math.edit") : t("math.title")}</DialogTitle>
                    <DialogDescription className="max-sm:sr-only">{t("math.hint")}</DialogDescription>
                </DialogHeader>
                <div className="min-w-0 rounded-xl border border-input focus-within:border-primary/60">
                    <div
                        ref={mount}
                        className={cn(
                            "flex h-24 max-h-[25dvh] min-h-16 flex-col overflow-y-auto px-2 py-1 sm:h-28",
                            "[--caret-color:var(--primary)] [--contains-highlight-background-color:transparent]",
                            "[--selection-background-color:color-mix(in_srgb,var(--primary)_15%,transparent)] [--selection-color:var(--foreground)]",
                            "[&_math-field::part(virtual-keyboard-toggle)]:hidden [&_math-field::part(menu-toggle)]:hidden",
                        )}
                    />
                    <div
                        className="flex items-center justify-between gap-1 border-t px-1.5 py-1"
                        onMouseDown={(e) => e.preventDefault()}
                    >
                        <Button
                            variant="ghost"
                            size="sm"
                            type="button"
                            className="px-2 text-accent-foreground"
                            onClick={() => {
                                const input = field.current!
                                input.focus()
                                if (input.value.includes("\\placeholder"))
                                    input.executeCommand("moveToNextPlaceholder")
                                else input.executeCommand("moveAfterParent")
                            }}
                        >
                            {t("math.next")}
                        </Button>
                        <div className="flex">
                            {tools.map(([action, Icon]) => (
                                <Button
                                    key={action}
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="max-sm:size-7"
                                    title={t("math." + action)}
                                    aria-label={t("math." + action)}
                                    onClick={() => {
                                        field.current?.focus()
                                        field.current?.executeCommand(action)
                                    }}
                                >
                                    <Icon />
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>
                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {t(error)}
                    </p>
                )}
                <div
                    className="min-h-0 overflow-y-auto overscroll-contain space-y-2 sm:space-y-3"
                    onMouseDown={(e) => e.preventDefault()}
                >
                    <div className="sticky top-0 z-10 flex gap-1 rounded-[10px] bg-muted p-1">
                        {(Object.keys(layouts) as (keyof typeof layouts)[]).map((name) => (
                            <button
                                key={name}
                                type="button"
                                aria-pressed={name === page}
                                className={cn(
                                    "flex-auto cursor-pointer whitespace-nowrap rounded-lg px-0.5 py-1.5 text-xs sm:flex-1 sm:px-2 sm:text-[13px] font-medium text-muted-foreground hover:text-foreground",
                                    name === page && "bg-card text-accent-foreground shadow-sm",
                                )}
                                onClick={() => setPage(name)}
                            >
                                {t("math." + name)}
                            </button>
                        ))}
                    </div>
                    <div className="grid items-start gap-2 sm:grid-cols-[1.14fr_1fr] sm:gap-5">
                        <div className={cn("grid gap-1.5", alphabet ? "grid-cols-7" : "grid-cols-4")}>
                            {layouts[page].map((value) => key(value))}
                        </div>
                        <div className="grid grid-cols-4 gap-1.5 max-sm:border-t max-sm:pt-2">
                            {pad.map((value, i) => key(value, i % 4 === 3))}
                        </div>
                    </div>
                </div>
                <DialogFooter className="-mx-3 -mb-3 flex-row items-center justify-end p-3 sm:-mx-5 sm:-mb-5 sm:p-4">
                    {code && (
                        <Button
                            variant="destructive-ghost"
                            size="icon"
                            type="button"
                            className="mr-auto"
                            aria-label={t("math.remove")}
                            title={t("math.remove")}
                            onClick={() => save("")}
                        >
                            <Trash2 />
                        </Button>
                    )}
                    <Button type="button" variant="outline" onClick={close}>
                        {t("practice.cancel")}
                    </Button>
                    <Button type="button" onClick={commit}>
                        {code ? t("math.apply") : t("math.insert")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
