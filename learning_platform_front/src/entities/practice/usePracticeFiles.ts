import { useState } from "react"
import { useTranslation } from "react-i18next"
import { practiceLimitMB } from "@/shared/lib/uploadLimits"

export function usePracticeFiles(kind: keyof typeof practiceLimitMB) {
    const maxMB = practiceLimitMB[kind]
    const { t } = useTranslation()
    const [rejected, setRejected] = useState<string[]>([])

    function validate(files: File[]) {
        const accepted: File[] = []
        const oversized: string[] = []
        for (const file of files) {
            if (file.size > maxMB * 1024 ** 2) oversized.push(file.name)
            else accepted.push(file)
        }
        setRejected(oversized)
        return accepted
    }

    return {
        validate,
        hint: t("practice.fileLimit", { max: maxMB }),
        warning: rejected.length ? t("practice.tooLarge", { names: rejected.join(", "), max: maxMB }) : "",
    }
}
