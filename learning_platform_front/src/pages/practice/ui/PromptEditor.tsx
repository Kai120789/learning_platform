import { lazy, Suspense, useEffectEvent, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { useTranslation } from "react-i18next"
import { Sigma, LoaderCircle } from "lucide-react"
import { EditorState, StateField } from "@codemirror/state"
import { Decoration, EditorView, WidgetType, keymap, type DecorationSet } from "@codemirror/view"
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands"
import { Button } from "@/shared/ui/button"
import { ReviewFormulaButton } from "./Formula"
import { formulaPattern, renderFormula } from "./math"

const FormulaDialog = lazy(() => import("./FormulaDialog"))
type Target = { from: number; to: number; code: string }

// Store the same text as before, but treat each formula as one editable unit.
class FormulaWidget extends WidgetType {
    constructor(
        readonly target: Target,
        readonly label: string,
        readonly open: (target: Target) => void,
    ) {
        super()
    }
    eq(other: FormulaWidget) {
        return other.target.from === this.target.from && other.target.code === this.target.code
    }
    toDOM() {
        const button = document.createElement("button")
        button.type = "button"
        button.title = this.label
        button.className =
            "mx-0.5 inline-block max-w-full cursor-pointer overflow-x-auto rounded-md border border-primary/20 bg-accent px-2 py-1 align-middle text-accent-foreground hover:border-primary focus-visible:ring-2 focus-visible:ring-ring"
        const html = renderFormula(this.target.code)
        if (html) button.innerHTML = html
        else button.textContent = this.label
        button.onclick = () => this.open(this.target)
        return button
    }
}

function formulas(label: string, open: (target: Target) => void) {
    function decorate(state: EditorState) {
        const matches = state.doc.toString().matchAll(formulaPattern)
        return Decoration.set(
            Array.from(matches, (match) => {
                const from = match.index
                const code = match[0]
                const to = from + code.length
                const widget = new FormulaWidget({ code, from, to }, label, open)
                return Decoration.replace({ widget }).range(from, to)
            }),
        )
    }
    return StateField.define<DecorationSet>({
        create: decorate,
        update: (value, tr) => (tr.docChanged ? decorate(tr.state) : value),
        provide: (field) => [
            EditorView.decorations.from(field),
            EditorView.atomicRanges.of((view) => view.state.field(field)),
        ],
    })
}

type Props = {
    editorRef: RefObject<EditorView | null>
    value: string
    change: (value: string, caret: number) => void
    compact?: boolean
    initialInsert?: number
    id?: string
    label?: string
    onCaret?: (caret: number) => void
    placeholder: string
    className: string
    children?: React.ReactNode
    disabled: boolean
}

export function PromptEditor({
    editorRef,
    compact = false,
    initialInsert,
    id,
    label: customLabel,
    value,
    change,
    onCaret,
    placeholder,
    className,
    disabled,
    children,
}: Props) {
    const { t } = useTranslation()
    const host = useRef<HTMLDivElement>(null)
    const [target, setTarget] = useState<Target | null>(() =>
        initialInsert == null ? null : { from: initialInsert, to: initialInsert, code: "" },
    )
    const initial = useRef(value)
    const onUpdate = useEffectEvent((text: string, caret: number) => change(text, caret))
    const label = customLabel ?? t("practice.prompt")
    const edit = t("math.edit")
    useLayoutEffect(() => {
        const view = new EditorView({
            parent: host.current!,
            doc: initial.current,
            extensions: [
                formulas(edit, setTarget),
                history(),
                keymap.of([...historyKeymap, ...defaultKeymap]),
                EditorView.contentAttributes.of({
                    ...(compact ? (id ? { id } : {}) : { id: "question-text" }),
                    "aria-label": label,
                    "aria-required": String(!compact),
                    spellcheck: "true",
                }),
                EditorView.lineWrapping,
                EditorView.updateListener.of((update) => {
                    if (update.docChanged)
                        onUpdate(update.state.doc.toString(), update.state.selection.main.head)
                }),
                EditorView.theme({
                    "&.cm-focused": { outline: "none" },
                    ".cm-scroller": { fontFamily: "inherit", lineHeight: "1.65", maxHeight: "20rem" },
                    ".cm-content": {
                        minHeight: "var(--prompt-height)",
                        padding: "10px 12px",
                        caretColor: "var(--foreground)",
                    },
                    ".cm-line": { padding: "0" },
                    ".katex-display": { margin: "0" },
                }),
            ],
        })
        editorRef.current = view
        return () => {
            editorRef.current = null
            view.destroy()
        }
    }, [editorRef, edit, label, compact, id])

    useLayoutEffect(() => {
        const view = editorRef.current
        if (view && view.state.doc.toString() !== value)
            view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })
    }, [editorRef, value])

    function save(latex: string) {
        const view = editorRef.current
        if (!view || !target) return
        const { from, to, code } = target
        const delimiter = code.startsWith("$$") ? "$$" : "$"
        const insert = latex ? delimiter + latex + delimiter : ""
        view.dispatch({
            changes: { from, to, insert },
            selection: { anchor: from + insert.length },
            scrollIntoView: true,
        })
        setTarget(null)
    }

    function insert() {
        const pos = editorRef.current?.state.selection.main.to ?? value.length
        setTarget({ from: pos, to: pos, code: "" })
    }
    return (
        <div className="space-y-2" inert={disabled}>
            <div className={className}>
                <div className="group/math relative min-w-0 overflow-hidden rounded-[10px] border border-input bg-card text-base focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/15 md:text-sm">
                    {!value && (
                        <span className="pointer-events-none absolute left-3 right-10 top-2.5 text-muted-foreground">
                            {placeholder}
                        </span>
                    )}
                    <div
                        ref={host}
                        className={compact ? "pr-10" : undefined}
                        onClick={() => onCaret?.(editorRef.current?.state.selection.main.head ?? 0)}
                    />
                    {compact && <ReviewFormulaButton open={insert} />}
                </div>
            </div>
            {!compact && (
                <div className="flex items-center justify-between flex-wrap gap-1">
                    <Button type="button" size="sm" variant="outline" aria-haspopup="dialog" onClick={insert}>
                        <Sigma className="text-accent-foreground" />
                        {t("exercise.formula")}
                    </Button>
                    {children}
                </div>
            )}
            {target && (
                <Suspense fallback={<LoaderCircle className="ml-2 inline size-4 animate-spin" />}>
                    <FormulaDialog
                        code={target.code}
                        save={save}
                        close={() => setTarget(null)}
                        restoreFocus={() => editorRef.current?.focus()}
                    />
                </Suspense>
            )}
        </div>
    )
}
