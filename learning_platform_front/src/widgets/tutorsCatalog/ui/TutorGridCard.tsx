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

export function TutorGridCard({ tutor }: { tutor: TutorCardData }) {
    const { t } = useTranslation()
    const handle = tutor.tgUsername?.replace(/^@/, "")

    return (
        <article className="relative flex h-full min-w-0 flex-col rounded-xl border border-border bg-card p-4 transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md">
            <div className="flex items-center gap-3">
                <Avatar className="size-12 shrink-0">
                    <AvatarFallback className="text-sm">{getTutorInitials(tutor)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold">
                        <Link to={getRouteTutor(tutor.id)} className="outline-none after:absolute after:inset-0 after:rounded-xl hover:underline">
                            {formatTutorName(tutor)}
                        </Link>
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {handle ? `@${handle}` : t("tutors.noUsername")}
                    </p>
                </div>
            </div>

            <div className="mt-3 flex min-w-0 flex-1 flex-wrap content-start gap-1">
                {tutor.subjects.map((subject) => (
                    <span key={subject.id} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                        {subjectLabel(subject)}
                    </span>
                ))}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <TutorRatingLabel rating={tutor.rating} reviewsCount={tutor.reviewsCount} studentsCount={tutor.studentsCount} />
                {handle && (
                    <a
                        href={`https://t.me/${handle}`}
                        target="_blank"
                        rel="noreferrer"
                        className={cn(buttonVariants({ size: "sm" }), "relative z-10")}
                    >
                        <Send className="size-3.5" />
                        {t("v2.tutors.write")}
                    </a>
                )}
            </div>
        </article>
    )
}
