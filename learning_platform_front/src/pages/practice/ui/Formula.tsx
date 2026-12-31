import { useRef, useState, type ComponentProps, type RefObject } from "react"
import { useTranslation } from "react-i18next"
import { Sigma } from "lucide-react"
import katex from "katex"
import "katex/dist/katex.min.css"
import { Textarea } from "@/shared/ui/Textarea"

const expression = /(\$\$[^$]+\$\$|\$[^$\n]+\$)/g

function Formula({ code }: { code: string }) {
    const { t } = useTranslation()
    let html
    try {
        const displayMode = code.startsWith("$$")
        html = katex.renderToString(displayMode ? code.slice(2, -2) : code.slice(1, -1), {
            displayMode,
            trust: false,
            maxSize: 10,
            maxExpand: 300,
            throwOnError: true,
        })
    } catch {
        return (
            <code className="text-destructive" title={t("exercise.invalidMath")}>
                {code}
            </code>
        )
    }
    return (
        <span
            className={
                code.startsWith("$$")
                    ? "block max-w-full overflow-x-auto"
                    : "inline-block max-w-full overflow-x-auto align-middle leading-normal"
            }
            dangerouslySetInnerHTML={{ __html: html }}
        />
    )
}

export function MathText({ text }: { text: string }) {
    return <>{text.split(expression).map((part, i) => (i % 2 ? <Formula key={i} code={part} /> : part))}</>
}

export function FormulaTools({
    target,
    update,
}: {
    target: RefObject<HTMLTextAreaElement | null>
    update: (s: string, caret: number) => void
}) {
    const { t } = useTranslation()
    const [expanded, toggle] = useState(false)
    function insert(template: string) {
        const input = target.current
        if (!input) return
        const { selectionStart: start, selectionEnd: end, value } = input
        const selected = value.slice(start, end)
        if (selected.includes("___") || selected.includes("$")) return
        const arg = selected || "x"
        const body = template.replace("@", () => arg)
        const inside = value.slice(0, start).split("\n").pop()!.split("$").length % 2 === 0
        const inserted = inside ? body : "$" + body + "$"
        const at = start + template.indexOf("@") + (inside ? 0 : 1)
        update(value.slice(0, start) + inserted + value.slice(end), at)
        queueMicrotask(() => {
            input.focus()
            input.setSelectionRange(at, at + arg.length)
        })
    }
    return (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 py-1 hover:text-accent-foreground"
                aria-expanded={expanded}
                onClick={() => toggle(!expanded)}
            >
                <Sigma className="size-4" />
                {t("exercise.formula")}
            </button>
            {expanded && (
                <>
                    {[
                        ["a/b", "\\frac{@}{2}"],
                        ["x²", "{@}^2"],
                        ["√x", "\\sqrt{@}"],
                        ["x₁", "{@}_1"],
                        ["LaTeX", "@"],
                    ].map(([label, form]) => (
                        <button
                            key={label}
                            type="button"
                            className="min-w-8 cursor-pointer rounded-md border bg-card px-2 py-1 font-medium text-foreground hover:bg-accent"
                            onClick={() => insert(form)}
                        >
                            {label}
                        </button>
                    ))}
                    <span className="basis-full">{t("exercise.mathHint")}</span>
                </>
            )}
        </div>
    )
}

export function ReviewText({
    value,
    update,
    ...props
}: Omit<ComponentProps<typeof Textarea>, "value" | "onChange"> & {
    value: string
    update: (v: string) => void
}) {
    const target = useRef<HTMLTextAreaElement>(null)
    return (
        <div className="space-y-1">
            <Textarea
                {...props}
                ref={target}
                value={value}
                onChange={(event) => update(event.target.value)}
            />
            <FormulaTools target={target} update={update} />
            {value.includes("$") && (
                <div className="whitespace-pre-wrap rounded-lg bg-surface-2 p-3 text-sm [overflow-wrap:anywhere]">
                    <MathText text={value} />
                </div>
            )}
        </div>
    )
}
