import { getDateLocale } from "@/shared/lib/dateLocale"
import { translate } from "@/shared/lib/translate"
import { format } from "date-fns"

export function greeting(date = new Date()) {
    const h = date.getHours()
    if (h < 5) return translate("interface.home.goodEvening")
    if (h < 12) return translate("interface.home.goodMorning")
    if (h < 18) return translate("interface.home.goodAfternoon")
    return translate("interface.home.goodEvening2")
}

export function todayLabel(date = new Date()) {
    return format(date, "EEEE, d MMMM", { locale: getDateLocale() })
}
