import { useTranslation } from "react-i18next"
import { Bell } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/Popover"


export function NotificationsPopover() {
    const { t } = useTranslation()

    return (
        <Popover>
            <PopoverTrigger
                aria-label={t("interface.navigation.notifications")}
                className="relative flex size-10 cursor-pointer items-center justify-center rounded-[10px] text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
            >
                <Bell className="size-[18px]" />
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-[min(380px,calc(100vw-1.5rem))] gap-0 p-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <p className="font-display text-lg font-semibold">{t("interface.navigation.notifications")}</p>
                </div>
                <p className="p-4 text-sm text-muted-foreground">{t("interface.navigation.noNewNotifications")}</p>
            </PopoverContent>
        </Popover>
    )
}
