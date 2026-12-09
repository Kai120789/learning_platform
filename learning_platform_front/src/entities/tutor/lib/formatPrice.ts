import { getIntlLocale } from "@/shared/lib/dateLocale"

export function formatPrice(price: number) {
    return new Intl.NumberFormat(getIntlLocale()).format(price)
}

export function formatRating(rating: number) {
    return new Intl.NumberFormat(getIntlLocale(), { maximumFractionDigits: 1 }).format(rating)
}
