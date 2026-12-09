import { useTranslation } from "react-i18next"
import type { LessonData } from "@/entities/lesson"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { LessonForm } from "@/widgets/lessonForm"

type EditLessonModalProps = {
    isOpen: boolean
    setIsOpen: (isOpen: boolean) => void
    lesson: LessonData | null
}

export function EditLessonModal({ isOpen, setIsOpen, lesson }: EditLessonModalProps) {
    const { t } = useTranslation()
    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="max-h-[92svh] overflow-x-hidden overflow-y-auto p-5 sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="pr-10 text-left text-lg">{t("editLesson.title")}</DialogTitle>
                </DialogHeader>
                {isOpen && lesson && (
                    <LessonForm
                        key={lesson.id}
                        mode="edit"
                        isOpen={isOpen}
                        lesson={lesson}
                        onDone={() => setIsOpen(false)}
                        onCancel={() => setIsOpen(false)}
                    />
                )}
            </DialogContent>
        </Dialog>
    )
}
