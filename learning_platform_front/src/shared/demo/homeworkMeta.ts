import { getDateLocale } from "@/shared/lib/dateLocale"
import { translate } from "@/shared/lib/translate"
import { differenceInCalendarDays, format } from "date-fns"

export function dueLabel(iso: string) {
    const days = differenceInCalendarDays(new Date(iso), new Date())
    if (days < 0) return { text: translate("interface.homework.daysOverdue", { v1: -days }), tone: "danger" as const }
    if (days === 0) return { text: translate("interface.homework.dueToday"), tone: "warn" as const }
    if (days === 1) return { text: translate("interface.homework.dueTomorrow"), tone: "warn" as const }
    return { text: translate("interface.homework.until", { v1: format(new Date(iso), "d MMMM", { locale: getDateLocale() }) }), tone: "muted" as const }
}

export const statusLabel = {
    assigned: { get text() { return translate("interface.homework.toDo") }, tone: "info" as const },
    submitted: { get text() { return translate("interface.homework.submitted4") }, tone: "muted" as const },
    review: { get text() { return translate("interface.homework.forReview") }, tone: "warn" as const },
    returned: { get text() { return translate("interface.homework.needsRevision") }, tone: "danger" as const },
    accepted: { get text() { return translate("interface.homework.accepted3") }, tone: "ok" as const },
}
