import { cva } from "class-variance-authority"

import { cn } from "@/shared/lib/utils"

const outlineStyle = "border-input bg-card shadow-[0_1px_1px_rgb(0_0_0/0.03)] hover:border-input hover:bg-surface-2"

export const buttonVariantsBase = cva(
    "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [@media(pointer:coarse)]:min-h-11 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    {
        variants: {
            variant: {
                default: "bg-primary text-primary-foreground shadow-[0_1px_2px_rgb(0_0_0/0.08)] hover:bg-primary/90",
                marker: "bg-marker text-marker-foreground hover:brightness-[0.97]",
                outline: [outlineStyle, "text-foreground"],
                secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary),var(--foreground)_6%)]",
                ghost: "text-foreground hover:bg-secondary aria-expanded:bg-secondary",
                destructive: [outlineStyle, "text-destructive"],
                "destructive-ghost": "text-destructive hover:bg-[var(--status-danger-bg)]",
                link: "h-auto px-0 text-primary underline-offset-4 hover:underline",
                inverse: "bg-foreground text-background hover:bg-foreground/90",
            },
            size: {
                default: "h-9 px-4",
                xs: "h-7 gap-1 rounded-[8px] px-2 text-xs [&_svg:not([class*='size-'])]:size-3.5",
                sm: "h-8 gap-1.5 rounded-[8px] px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
                lg: "h-11 px-5 text-[15px]",
                icon: "size-9",
                "icon-xs": "size-7 rounded-[8px]",
                "icon-sm": "size-8 rounded-[8px]",
                "icon-lg": "size-12",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    },
)

/** cva + tailwind-merge so callers can override display/size classes safely. */
export function buttonVariants(...args: Parameters<typeof buttonVariantsBase>) {
    return cn(buttonVariantsBase(...args))
}

