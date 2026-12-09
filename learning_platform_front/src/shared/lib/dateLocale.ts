import { enUS, ru } from "date-fns/locale"
import i18next from "i18next"
import { useTranslation } from "react-i18next"

export function getIntlLocale() {
    const language = i18next.resolvedLanguage ?? i18next.language ?? "ru"
    return language.toLowerCase().startsWith("en") ? "en-US" : "ru-RU"
}

export function getDateLocale() {
    return getIntlLocale() === "en-US" ? enUS : ru
}

export function useDateLocale() {
    useTranslation()
    return getDateLocale()
}

export function useIntlLocale() {
    useTranslation()
    return getIntlLocale()
}
