import { cn } from "@/shared/lib/utils"

export type TabItem<T extends string> = { id: T; label: string; count?: number }

export function Tabs<T extends string>({ items, value, onChange, label, className }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; label: string; className?: string }) {
    return (
        <div role="tablist" aria-label={label} className={cn("flex gap-1 overflow-x-auto border-b border-border", className)}>
            {items.map((item) => {
                const active = item.id === value
                return (
                    <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(item.id)}
                        className={cn(
                            "relative -mb-px flex h-10 shrink-0 cursor-pointer items-center gap-2 px-3 text-sm whitespace-nowrap transition-colors",
                            active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {item.label}
                        {typeof item.count === "number" && (
                            <span className={cn("num rounded-full px-1.5 text-[11px]", active ? "bg-accent text-accent-foreground" : "bg-secondary")}>{item.count}</span>
                        )}
                        {active && <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-t-full bg-primary" aria-hidden />}
                    </button>
                )
            })}
        </div>
    )
}
