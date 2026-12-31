import { lazy, Suspense, useRef, useState, type ComponentProps } from "react"
import { Sigma, LoaderCircle } from "lucide-react"
import type { EditorView } from "@codemirror/view"
import { Button } from "@/shared/ui/button"
import { cn } from "@/shared/lib/utils"
import { useTranslation } from "react-i18next"
import "katex/dist/katex.min.css"
import { Textarea } from "@/shared/ui/Textarea"
import { formulaPattern, renderFormula } from "./math"

function Formula({ code }: { code: string }) {
    const { t } = useTranslation()
    const html = renderFormula(code)
    if (!html) return <span className="text-destructive">{t("exercise.invalidMath")}</span>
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
    return (
        <>{text.split(formulaPattern).map((part, i) => (i % 2 ? <Formula key={i} code={part} /> : part))}</>
    )
}

const RichEditor = lazy(() =>
    import("./PromptEditor").then(({ PromptEditor }) => ({ default: PromptEditor })),
)

export function ReviewFormulaButton({ open }: { open: () => void }) {
    const { t } = useTranslation()
    return (
        <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            className="absolute right-1.5 top-1.5 text-muted-foreground opacity-0 group-focus-within/math:opacity-100 group-hover/math:opacity-100 [@media(pointer:coarse)]:opacity-100"
            title={t("exercise.formula")}
            aria-label={t("exercise.formula")}
            aria-haspopup="dialog"
            onMouseDown={(e) => e.preventDefault()}
            onClick={open}
        >
            <Sigma />
        </Button>
    )
}

export function ReviewText({
    value,
    update,
    className,
    ...props
}: Omit<ComponentProps<typeof Textarea>, "value" | "onChange"> & {
    value: string
    update: (v: string) => void
}) {
    const { t } = useTranslation()
    const plain = useRef<HTMLTextAreaElement>(null)
    const editorRef = useRef<EditorView>(null)
    const [insertAt, setInsertAt] = useState<number>()
    const [hasMath] = useState(() => value.search(formulaPattern) >= 0)
    // Keep ordinary comments lightweight, even in a long submission.
    if (hasMath || insertAt != null)
        return (
            <Suspense fallback={<LoaderCircle className="size-4 animate-spin" />}>
                <RichEditor
                    editorRef={editorRef}
                    value={value}
                    change={update}
                    compact
                    initialInsert={insertAt}
                    id={props.id}
                    label={props["aria-label"] ?? props.placeholder ?? t("review.general")}
                    placeholder={props.placeholder ?? ""}
                    disabled={!!props.disabled}
                    className={cn(
                        className,
                        props.rows === 4
                            ? "[--prompt-height:7rem]"
                            : props.rows === 3
                              ? "[--prompt-height:5.25rem]"
                              : "[--prompt-height:4rem]",
                    )}
                />
            </Suspense>
        )
    return (
        <div className={cn("group/math relative", className)}>
            <Textarea
                {...props}
                className="pr-10"
                ref={plain}
                value={value}
                onChange={(event) => update(event.target.value)}
            />
            {!props.disabled && (
                <ReviewFormulaButton open={() => setInsertAt(plain.current?.selectionEnd ?? value.length)} />
            )}
        </div>
    )
}
