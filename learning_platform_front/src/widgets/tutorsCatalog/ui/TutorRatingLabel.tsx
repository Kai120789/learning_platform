import { Star, Users } from "lucide-react"
import { formatRating } from "@/entities/tutor"
import { useTranslation } from "react-i18next"

const MIN_REVIEWS_FOR_RATING = 3

type TutorRatingLabelProps = {
    rating: number
    reviewsCount: number
    studentsCount: number
}

export function TutorRatingLabel({ rating, reviewsCount, studentsCount }: TutorRatingLabelProps) {
    const { t } = useTranslation()
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {reviewsCount >= MIN_REVIEWS_FOR_RATING ? (
                <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-current text-foreground" aria-hidden />
                    <span className="font-semibold text-foreground">{formatRating(rating)}</span>
                    · {t("tutors.reviewsCount", { count: reviewsCount })}
                </span>
            ) : (
                <span>{reviewsCount > 0 ? t("tutors.reviewsCount", { count: reviewsCount }) : t("v2.tutors.new")}</span>
            )}
            <span className="inline-flex items-center gap-1">
                <Users className="size-3.5" aria-hidden />
                {t("v2.tutors.studentsCount", { count: studentsCount })}
            </span>
        </div>
    )
}
