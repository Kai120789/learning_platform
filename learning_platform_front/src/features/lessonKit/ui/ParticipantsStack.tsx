import { useTranslation } from "react-i18next"
import { formatPersonName, personInitials, type Person } from "@/entities/user"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { cn } from "@/shared/lib/utils"

const tints = [
    "bg-[oklch(0.92_0.04_264)] text-[oklch(0.4_0.12_264)]",
    "bg-[oklch(0.92_0.05_155)] text-[oklch(0.4_0.1_155)]",
    "bg-[oklch(0.93_0.05_60)] text-[oklch(0.45_0.1_55)]",
    "bg-[oklch(0.92_0.05_320)] text-[oklch(0.42_0.12_320)]",
]

export function ParticipantsStack({
    people,
    max = 4,
    className,
}: {
    people: Array<{ id: number; person?: Person }>
    max?: number
    className?: string
}) {
    const { t } = useTranslation()
    if (people.length === 0) return null
    const shown = people.slice(0, max)
    const rest = people.length - shown.length
    const label = people.map((item) => formatPersonName(item.person, item.id, t("v2.lesson.student"))).join(", ")

    return (
        <span className={cn("inline-flex items-center", className)} title={label} aria-label={label} role="img">
            {shown.map((item, index) => (
                <Avatar key={item.id} className={cn("size-7 border-2 border-card", index > 0 && "-ml-2")}>
                    <AvatarFallback className={cn("text-[11px] font-semibold", tints[item.id % tints.length])}>
                        {personInitials(item.person)}
                    </AvatarFallback>
                </Avatar>
            ))}
            {rest > 0 && (
                <span className="-ml-2 flex size-7 items-center justify-center rounded-full border-2 border-card bg-muted text-[11px] font-semibold text-muted-foreground">
                    +{rest}
                </span>
            )}
        </span>
    )
}
