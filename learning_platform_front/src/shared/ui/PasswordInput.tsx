import { useState, type ComponentProps } from "react"
import { useTranslation } from "react-i18next"
import { Eye, EyeOff } from "lucide-react"
import { Input } from "@/shared/ui/Input"
import { cn } from "@/shared/lib/utils"

export function PasswordInput({ className, ...props }: Omit<ComponentProps<"input">, "type">) {
    const { t } = useTranslation()
    const [visible, setVisible] = useState(false)
    return (
        <div className="relative">
            <Input {...props} type={visible ? "text" : "password"} className={cn("pr-10", className)} />
            <button
                type="button"
                onClick={() => setVisible((value) => !value)}
                className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                aria-label={visible ? t("v2.auth.hidePassword") : t("v2.auth.showPassword")}
                aria-pressed={visible}
            >
                {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
        </div>
    )
}
