import type { LucideIcon } from "lucide-react"
import { cn } from "@/shared/lib/utils"

export type SegmentOption<T extends string> = {
    value: T
    label: string
    icon?: LucideIcon
}

type SegmentedControlProps<T extends string> = {
    value: T
    onChange: (value: T) => void
    options: SegmentOption<T>[]
    ariaLabel: string
    className?: string
}

export function SegmentedControl<T extends string>({
    value,
    onChange,
    options,
    ariaLabel,
    className,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="group"
            aria-label={ariaLabel}
            className={cn("inline-flex shrink-0 rounded-lg bg-muted p-0.5", className)}
        >
            {options.map(({ value: optionValue, label, icon: Icon }) => {
                const active = optionValue === value
                return (
                    <button
                        key={optionValue}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(optionValue)}
                        className={cn(
                            "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                        )}
                    >
                        {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
                        {label}
                    </button>
                )
            })}
        </div>
    )
}
