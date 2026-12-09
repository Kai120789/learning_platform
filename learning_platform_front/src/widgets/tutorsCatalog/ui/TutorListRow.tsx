import { subjectLabel } from "@/entities/subject/lib/subjectLabel"
import { Link } from "react-router-dom"
import { Send } from "lucide-react"
import { useTranslation } from "react-i18next"
import { getRouteTutor } from "@/app/router/routePaths"
import { formatTutorName, getTutorInitials, type TutorCardData } from "@/entities/tutor"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { cn } from "@/shared/lib/utils"
import { TutorRatingLabel } from "./TutorRatingLabel"

export function TutorListRow({ tutor }: { tutor: TutorCardData }) {
    const { t } = useTranslation()
    const handle = tutor.tgUsername?.replace(/^@/, "")

    return (
        <article className="relative flex flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md lg:flex-row lg:items-center lg:gap-4">
            <div className="flex min-w-0 items-center gap-3 lg:w-60 lg:shrink-0">
                <Avatar className="size-11 shrink-0">
                    <AvatarFallback className="text-sm">{getTutorInitials(tutor)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">
                        <Link to={getRouteTutor(tutor.id)} className="outline-none after:absolute after:inset-0 after:rounded-xl hover:underline">
                            {formatTutorName(tutor)}
                        </Link>
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{handle ? `@${handle}` : t("tutors.noUsername")}</p>
                </div>
            </div>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
                {tutor.subjects.map((subject) => (
                    <span key={subject.id} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">{subjectLabel(subject)}</span>
                ))}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3">
                <TutorRatingLabel rating={tutor.rating} reviewsCount={tutor.reviewsCount} studentsCount={tutor.studentsCount} />
                {handle && (
                    <a href={`https://t.me/${handle}`} target="_blank" rel="noreferrer" className={cn(buttonVariants({ size: "sm" }), "relative z-10")}>
                        <Send className="size-3.5" />
                        {t("v2.tutors.write")}
                    </a>
                )}
            </div>
        </article>
    )
}
