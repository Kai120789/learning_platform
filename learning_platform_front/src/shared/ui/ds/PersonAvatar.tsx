import { cn } from "@/shared/lib/utils"
import { initialsOf } from "./initials"

const tints = [
    "bg-[#e3f2e9] text-[#17603f] dark:bg-[#18352a] dark:text-[#a8e3c4]",
    "bg-[#e6eefb] text-[#234a8a] dark:bg-[#1c2a42] dark:text-[#b9cff5]",
    "bg-[#fbeae1] text-[#8f3f1c] dark:bg-[#3a2318] dark:text-[#f2ab88]",
    "bg-[#efe9fb] text-[#553a99] dark:bg-[#2a2142] dark:text-[#c4b0f5]",
    "bg-[#fbf1c6] text-[#6b4b04] dark:bg-[#3a3214] dark:text-[#f3dc8a]",
]

const sizes = { xs: "size-6 text-[10px]", sm: "size-8 text-xs", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-20 text-2xl" }


export function PersonAvatar({
    name,
    id = 0,
    src,
    size = "md",
    className,
    ring,
}: {
    name: string
    id?: number
    src?: string | null
    size?: keyof typeof sizes
    className?: string
    ring?: boolean
}) {
    const tint = tints[Math.abs(id || name.length) % tints.length]
    return (
        <span
            className={cn(
                "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold select-none",
                sizes[size],
                tint,
                ring && "ring-2 ring-card",
                className,
            )}
            aria-hidden
        >
            {src ? <img src={src} alt="" className="size-full object-cover" /> : initialsOf(name)}
        </span>
    )
}

export function AvatarStack({ people, max = 4, size = "sm" }: { people: { id: number; name: string }[]; max?: number; size?: "xs" | "sm" }) {
    const shown = people.slice(0, max)
    const rest = people.length - shown.length
    const label = people.map((person) => person.name).join(", ")
    return (
        <span className="inline-flex items-center" role="img" aria-label={label} title={label}>
            {shown.map((person, index) => (
                <PersonAvatar key={person.id} id={person.id} name={person.name} size={size} ring className={index ? "-ml-1.5" : ""} />
            ))}
            {rest > 0 && (
                <span className={cn("-ml-2 inline-flex items-center justify-center rounded-full bg-secondary font-semibold text-muted-foreground ring-2 ring-card", size === "xs" ? "size-6 text-[10px]" : "size-8 text-xs")}>
                    +{rest}
                </span>
            )}
        </span>
    )
}
