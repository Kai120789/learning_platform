import { enUS, ru } from "date-fns/locale"
import { useTranslation } from "react-i18next"

export function useDateLocale() {
    const { i18n } = useTranslation()
    const lang = (i18n.resolvedLanguage ?? i18n.language ?? "ru").toLowerCase()
    return lang.startsWith("en") ? enUS : ru
}

export function useIntlLocale() {
    const { i18n } = useTranslation()
    const lang = (i18n.resolvedLanguage ?? i18n.language ?? "ru").toLowerCase()
    return lang.startsWith("en") ? "en-US" : "ru-RU"
}
