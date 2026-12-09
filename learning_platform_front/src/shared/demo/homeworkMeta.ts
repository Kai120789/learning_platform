import { differenceInCalendarDays, format } from "date-fns"
import { ru } from "date-fns/locale"

export function dueLabel(iso: string) {
    const days = differenceInCalendarDays(new Date(iso), new Date())
    if (days < 0) return { text: `просрочено на ${-days} дн.`, tone: "danger" as const }
    if (days === 0) return { text: "сдать сегодня", tone: "warn" as const }
    if (days === 1) return { text: "сдать завтра", tone: "warn" as const }
    return { text: `до ${format(new Date(iso), "d MMMM", { locale: ru })}`, tone: "muted" as const }
}

export const statusLabel = {
    assigned: { text: "Нужно сделать", tone: "info" as const },
    submitted: { text: "Сдано", tone: "muted" as const },
    review: { text: "На проверке", tone: "warn" as const },
    returned: { text: "На доработке", tone: "danger" as const },
    accepted: { text: "Принято", tone: "ok" as const },
}
