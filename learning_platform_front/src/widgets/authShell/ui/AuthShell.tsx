import { useTranslation } from "react-i18next"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { CalendarCheck2, ClipboardCheck, PenLine } from "lucide-react"
import { Logo } from "@/widgets/appShell"

/** Two-column auth layout: form on the left, brand panel on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
    const { t } = useTranslation()
    return (
        <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div className="flex flex-col px-5 py-6 sm:px-10">
                <Link to="/welcome" className="self-start" aria-label={t("interface.auth.shell.goToTheHomePage")}><Logo /></Link>
                <div className="flex flex-1 items-center justify-center py-10">
                    <div className="w-full max-w-[420px] animate-rise">{children}</div>
                </div>
                <p className="text-xs text-muted-foreground">© {new Date().getFullYear()}{t("interface.auth.shell.learningExamPreparation")}</p>
            </div>
            <aside className="relative hidden overflow-hidden bg-brand text-brand-foreground lg:flex lg:flex-col lg:justify-center lg:gap-12 lg:p-14">
                <div className="relative">
                    <p className="text-sm text-brand-foreground/70">{t("interface.auth.shell.forStudentsAndTutors")}</p>
                    <h2 className="mt-4 max-w-md font-display text-[34px] leading-[1.1] font-semibold text-brand-foreground">{t("interface.auth.shell.prepareForExamsWithConfidenceAnd")}</h2>
                </div>
                <ul className="relative space-y-5">
                    {[
                        { icon: CalendarCheck2, title: t("interface.auth.shell.joinALessonInOneClick"), text: t("interface.auth.shell.theCallWhiteboardAndMaterialsAre") },
                        { icon: ClipboardCheck, title: t("interface.auth.shell.practicesInOnePlace"), text: t("interface.auth.shell.submitPhotosAndGetFeedbackAnd") },
                        { icon: PenLine, title: t("interface.auth.shell.sharedWhiteboard"), text: t("interface.auth.shell.drawAndSolveProblemsTogetherDuring") },
                    ].map((item) => (
                        <li key={item.title} className="flex gap-4">
                            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-brand-foreground" aria-hidden><item.icon className="size-5" /></span>
                            <span>
                                <span className="block font-medium text-brand-foreground">{item.title}</span>
                                <span className="block text-sm text-brand-foreground/70">{item.text}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </aside>
        </div>
    )
}
