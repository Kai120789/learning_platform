import { useEffect } from "react"
import { useTranslation } from "react-i18next"

export function useHtmlLang() {
    const { i18n } = useTranslation()
    const lang = (i18n.resolvedLanguage ?? i18n.language ?? "ru").slice(0, 2)
    useEffect(() => {
        document.documentElement.lang = lang
    }, [lang])
}
