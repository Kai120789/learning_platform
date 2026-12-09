import { getIntlLocale } from "@/shared/lib/dateLocale"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { BookOpen, Layers, Plus, Users } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { getSampleCourses, type Course } from "@/shared/demo/extras"
import { Button } from "@/shared/ui/button"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState } from "@/shared/ui/States"
import { PersonAvatar, PreviewNote, ProgressBar, SubjectTag, Tabs, subjectColor } from "@/shared/ui/ds"

type Tab = "mine" | "catalog"

function CourseCard({ course, mode, onEnroll }: { course: Course; mode: "student" | "tutor" | "catalog"; onEnroll?: (course: Course) => void }) {
    const { t } = useTranslation()
    return (
        <li className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
            <div className="relative h-24 px-5 pt-4" style={{ background: `color-mix(in srgb, ${subjectColor(course.subjectId)} 12%, var(--card))` }}>
                <span className="inline-flex rounded-md bg-card px-2 py-0.5 text-xs font-semibold">{course.exam}</span>
                <BookOpen className="absolute right-5 bottom-4 size-9 opacity-25" style={{ color: subjectColor(course.subjectId) }} aria-hidden />
            </div>
            <div className="flex flex-1 flex-col p-5">
                <SubjectTag id={course.subjectId} title={course.subject} size="sm" className="self-start" />
                <h2 className="mt-2 text-[17px] leading-snug font-semibold">{course.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5"><Layers className="size-3.5" aria-hidden />{course.modules}{t("interface.courses.modules")}{course.lessons}{t("interface.courses.lessons")}</span>
                    <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" aria-hidden />{course.students}{t("interface.courses.students")}</span>
                </div>

                <div className="mt-auto pt-5">
                    {mode === "student" && typeof course.progress === "number" ? (
                        <>
                            <div className="mb-1.5 flex justify-between text-sm"><span className="truncate pr-3 text-muted-foreground">{course.nextModule}</span><span className="num font-medium">{Math.round(course.progress * 100)}%</span></div>
                            <ProgressBar value={course.progress} />
                            <Button className="mt-4 w-full">{t("interface.courses.continue")}</Button>
                        </>
                    ) : mode === "tutor" ? (
                        <div className="flex items-center justify-between gap-3">
                            <span className="num text-sm"><span className="text-lg font-semibold">{course.pricePerMonth.toLocaleString(getIntlLocale())} ₽</span>{t("interface.courses.mo")}</span>
                            <Button size="sm" variant="outline">{t("interface.courses.edit")}</Button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3 border-t border-border pt-4">
                            <PersonAvatar name={course.tutor} id={course.tutorId} size="sm" />
                            <Link to={`/tutors/${course.tutorId}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-primary">{course.tutor}</Link>
                            <span className="num text-sm font-semibold whitespace-nowrap">{course.pricePerMonth.toLocaleString(getIntlLocale())}{t("interface.courses.mo2")}</span>
                            {onEnroll && <Button size="sm" onClick={() => onEnroll(course)}>{t("interface.courses.enroll")}</Button>}
                        </div>
                    )}
                </div>
            </div>
        </li>
    )
}

export default function CoursesPage() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const myId = useAppSelector(getUserFullData)?.user.userID
    const [params, setParams] = useSearchParams()
    const [enrolled, setEnrolled] = useState<number[]>([])
    const items = getSampleCourses(t).map(course => enrolled.includes(course.id)
        ? { ...course, progress: 0, nextModule: t("interface.courses.module1"), students: course.students + 1 }
        : course,
    )
    const tab = (params.get("tab") as Tab) || "mine"

    const mine = canEdit ? items.filter((course) => course.tutorId === myId || myId === 100) : items.filter((course) => typeof course.progress === "number")
    const catalog = items.filter((course) => !mine.includes(course))
    const list = tab === "mine" ? mine : catalog

    const enroll = (course: Course) => {
        setEnrolled(previous => [...previous, course.id])
        dispatch(notificationActions.addNotification({ message: t("interface.courses.youEnrolledIn", { v1: course.title }), type: "success" }))
    }

    return (
        <PageContainer>
            <PageHeader
                title={t("interface.courses.courses")}
                description={canEdit ? t("interface.courses.coursesYouTeachWithModulesLessons") : t("interface.courses.examPrepCoursesTaughtByTutors")}
                actions={<><PreviewNote />{canEdit && <Button><Plus className="size-4" />{t("interface.courses.newCourse")}</Button>}</>}
            />
            <Tabs<Tab>
                label={t("interface.courses.courses")}
                value={tab}
                onChange={(id) => setParams(id === "mine" ? {} : { tab: id }, { replace: true })}
                items={[
                    { id: "mine", label: canEdit ? t("interface.courses.myCourses") : t("interface.courses.enrolled"), count: mine.length },
                    { id: "catalog", label: t("interface.courses.catalog"), count: catalog.length },
                ]}
            />
            {list.length === 0 ? (
                <EmptyState title={tab === "mine" ? t("interface.courses.noCoursesYet") : t("interface.courses.theCatalogIsEmpty")} description={tab === "mine" && !canEdit ? t("interface.courses.chooseACourseFromTheCatalog") : undefined} />
            ) : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
                    {list.map((course) => (
                        <CourseCard key={course.id} course={course} mode={tab === "catalog" ? "catalog" : canEdit ? "tutor" : "student"} onEnroll={!canEdit ? enroll : undefined} />
                    ))}
                </ul>
            )}
        </PageContainer>
    )
}
