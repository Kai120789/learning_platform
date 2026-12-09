import { useTranslation } from "react-i18next"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { LessonForm } from "@/widgets/lessonForm"

type CreateLessonModalProps = {
    isOpen: boolean
    setIsOpen: (isOpen: boolean) => void
    defaultStartTime?: Date | null
    presetUserIds?: number[] | null
}

export function CreateLessonModal({ isOpen, setIsOpen, defaultStartTime = null, presetUserIds = null }: CreateLessonModalProps) {
    const { t } = useTranslation()
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-h-[92svh] overflow-x-hidden overflow-y-auto p-5 sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="pr-10 text-left text-lg">{t("v2.lessonForm.createTitle")}</DialogTitle>
                </DialogHeader>
                {isOpen && (
                    <LessonForm
                        mode="create"
                        isOpen={isOpen}
                        defaultStart={defaultStartTime}
                        presetUserIds={presetUserIds}
                        onDone={() => setIsOpen(false)}
                        onCancel={() => setIsOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
