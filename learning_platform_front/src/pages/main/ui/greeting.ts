import { format } from "date-fns"
import { ru } from "date-fns/locale"

export function greeting(date = new Date()) {
    const h = date.getHours()
    if (h < 5) return "Доброй ночи"
    if (h < 12) return "Доброе утро"
    if (h < 18) return "Добрый день"
    return "Добрый вечер"
}

export function todayLabel(date = new Date()) {
    return format(date, "EEEE, d MMMM", { locale: ru })
}

export function plural(n: number, one: string, few: string, many: string) {
    const mod10 = n % 10
    const mod100 = n % 100
    if (mod10 === 1 && mod100 !== 11) return one
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
    return many
}
