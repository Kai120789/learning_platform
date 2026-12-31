import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { Pagination } from "@/shared/ui/Pagination"
import { ErrorState } from "@/shared/ui/States"
import { PAGE_SIZE, usePageSearch } from "@/shared/lib/usePageSearch"
import { getIntlLocale } from "@/shared/lib/dateLocale"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Clock, Pencil, Plus, Trash2 } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import {
    addTutorOffer,
    deleteOneTutorOffer,
    deleteOneTutorStudent,
    formatPrice,
    formatTutorName,
    formatTutorSubject,
    getOneTutor,
    getTutorInitials,
    getTutorIsStudentsLoading,
    getTutorIsTeachingLoading,
    getTutorStudents,
    getTutorTeaching,
    updateTutorOffer,
    updateTutorSubjects,
    type TutorOfferData,
} from "@/entities/tutor"
import { getSubjects } from "@/entities/subject"
import { getUserFullData } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { Button } from "@/shared/ui/button"
import { Badge } from "@/shared/ui/Badge"
import { Avatar, AvatarFallback } from "@/shared/ui/Avatar"
import { TutorOfferDialog } from "./TutorOfferDialog"
import { useConfirm } from "@/shared/ui/confirmContext"
import { TutorSubjectsDialog } from "./TutorSubjectsDialog"
import { TutorAddStudentsDialog } from "./TutorAddStudentsDialog"

export function TutorTeachingSettings() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const userId = useAppSelector(getUserFullData)?.user.userID
    const teaching = useAppSelector(getTutorTeaching)
    const isLoading = useAppSelector(getTutorIsTeachingLoading)
    const isStudentsLoading = useAppSelector(getTutorIsStudentsLoading)
    const studentsFailed = useAppSelector(state => state.tutor.studentsFailed)
    const studentsPanel = useRef<HTMLElement>(null)
    const [page, setPage] = useState(1)
    const [search, setSearch] = useState("")
    const [days, setDays] = useState("")
    const [version, setVersion] = useState(0)
    const refresh = () => setVersion(v => v + 1)
    const query = usePageSearch(search)
    const fetching = isStudentsLoading || query === null
    const allSubjects = useAppSelector(getSubjects) ?? []
    const confirm = useConfirm()

    const selectedSubjectIds = teaching?.subjectIds ?? []
    const [subjectsDialogOpen, setSubjectsDialogOpen] = useState(false)
    const [offerDialogOpen, setOfferDialogOpen] = useState(false)
    const [studentsDialogOpen, setStudentsDialogOpen] = useState(false)
    const [editingOffer, setEditingOffer] = useState<TutorOfferData | null>(null)

    useEffect(() => {
        if (userId) {
            dispatch(getOneTutor({ tutorId: userId, purpose: "teaching" }))
        }
    }, [dispatch, userId])


    useEffect(() => {
        if (!userId || query === null) return
        const task = dispatch(getTutorStudents({
            page, limit: PAGE_SIZE, search: query || undefined,
            interactedWithinDays: days ? Number(days) : undefined,
        }))
        return () => task.abort()
    }, [userId, query, days, dispatch, page, version])

    const selectedSubjects = allSubjects.filter(subject => selectedSubjectIds.includes(subject.id))

    const onSaveSubjects = async (subjectIds: number[]) => {
        const response = await dispatch(updateTutorSubjects(subjectIds))
        if (response.meta.requestStatus === "fulfilled") {
            dispatch(notificationActions.addNotification({
                message: t("tutors.subjectsSaveSuccess"),
                type: "success",
            }))
            return true
        }
        dispatch(notificationActions.addNotification({
            message: t("tutors.subjectsSaveError"),
            type: "error",
        }))
        return false
    }

    const onSubmitOffer = async (values: {
        title: string
        description?: string | null
        subject_id: number
        price: number
        duration_minutes?: number | null
    }) => {
        const response = editingOffer
            ? await dispatch(updateTutorOffer({ id: editingOffer.id, ...values }))
            : await dispatch(addTutorOffer(values))

        if (response.meta.requestStatus === "fulfilled") {
            dispatch(notificationActions.addNotification({
                message: editingOffer ? t("tutors.offerUpdateSuccess") : t("tutors.offerCreateSuccess"),
                type: "success",
            }))
            return true
        }
        dispatch(notificationActions.addNotification({
            message: editingOffer ? t("tutors.offerUpdateError") : t("tutors.offerCreateError"),
            type: "error",
        }))
        return false
    }

    const onDeleteOffer = async (offerId: number) => {
        const ok = await confirm({ title: t("v2.teaching.deleteOfferTitle"), confirmText: t("common.delete"), tone: "danger" })
        if (!ok) return
        const response = await dispatch(deleteOneTutorOffer(offerId))
        if (response.meta.requestStatus === "fulfilled") {
            dispatch(notificationActions.addNotification({
                message: t("tutors.offerDeleteSuccess"),
                type: "success",
            }))
        } else {
            dispatch(notificationActions.addNotification({
                message: t("tutors.offerDeleteError"),
                type: "error",
            }))
        }
    }

    const onDeleteStudent = async (studentId: number) => {
        const ok = await confirm({
            title: t("v2.teaching.deleteStudentTitle"),
            description: t("v2.teaching.deleteStudentText"),
            confirmText: t("v2.groups.remove"),
            tone: "danger",
        })
        if (!ok) return
        const response = await dispatch(deleteOneTutorStudent(studentId))
        refresh()
        if (response.meta.requestStatus === "fulfilled") {
            dispatch(notificationActions.addNotification({
                message: t("tutors.studentDeleteSuccess"),
                type: "success",
            }))
        } else {
            dispatch(notificationActions.addNotification({
                message: t("tutors.studentDeleteError"),
                type: "error",
            }))
        }
    }

    return (
        <div className="space-y-5">
            <section className="overflow-hidden rounded-lg border border-border bg-background">
                <div className="flex items-start justify-between gap-3 px-4 py-3.5">
                    <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-medium">{t("tutors.mySubjects")}</h3>
                        <p className="text-xs text-muted-foreground">{t("tutors.mySubjectsHint")}</p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setSubjectsDialogOpen(true)}
                    >
                        {t("tutors.editSubjects")}
                    </Button>
                </div>
                <div className="px-4 pb-4">
                    {selectedSubjects.length === 0 ? (
                        <p className="text-sm text-muted-foreground">{t("tutors.emptySubjects")}</p>
                    ) : (
                        <div className="flex flex-wrap gap-1.5">
                            {selectedSubjects.map((subject) => (
                                <Badge key={subject.id} variant="secondary" className="text-xs">
                                    {formatTutorSubject(subject)}
                                </Badge>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-border bg-background">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="space-y-1">
                        <h3 className="text-sm font-medium">{t("tutors.myOffers")}</h3>
                        <p className="text-xs text-muted-foreground">{t("tutors.myOffersHint")}</p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        disabled={selectedSubjects.length === 0}
                        onClick={() => {
                            setEditingOffer(null)
                            setOfferDialogOpen(true)
                        }}
                    >
                        <Plus className="size-3.5" />
                        {t("tutors.addOffer")}
                    </Button>
                </div>
                {selectedSubjects.length === 0 ? (
                    <div className="px-4 pb-4 text-sm text-muted-foreground">
                        {t("tutors.offersNeedSubjects")}
                    </div>
                ) : (teaching?.offers.length ?? 0) === 0 ? (
                    <div className="px-4 pb-4 text-sm text-muted-foreground">
                        {t("tutors.emptyOffers")}
                    </div>
                ) : (
                    <div className="divide-y divide-border px-4">
                        {teaching?.offers.map((offer) => {
                            const subjectLabel = formatTutorSubject(offer.subject)
                            return (
                                <div
                                    key={offer.id}
                                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex min-w-0 items-baseline gap-2">
                                            <span className="truncate text-sm font-medium">
                                                {offer.title}
                                            </span>
                                            {subjectLabel && (
                                                <span className="shrink-0 text-sm text-muted-foreground">
                                                    {subjectLabel}
                                                </span>
                                            )}
                                        </div>
                                        {offer.description && (
                                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                {offer.description}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-3">
                                        <div className="min-w-20 sm:text-right">
                                            <div className="text-base font-semibold leading-tight">
                                                {t("tutors.price", { price: formatPrice(offer.price) })}
                                            </div>
                                            {offer.durationMinutes != null && (
                                                <div className="mt-0.5 inline-flex items-center gap-1 text-sm text-muted-foreground">
                                                    <Clock className="size-3.5" />
                                                    {t("common.minutes", { count: offer.durationMinutes })}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-1">
                                            <Button
                                                type="button"
                                                size="icon-sm"
                                                variant="ghost"
                                                onClick={() => {
                                                    setEditingOffer(offer)
                                                    setOfferDialogOpen(true)
                                                }}
                                            >
                                                <Pencil className="size-3.5" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon-sm"
                                                variant="ghost"
                                                aria-label={t("common.delete")}
                                                onClick={() => onDeleteOffer(offer.id)}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </section>

            <section ref={studentsPanel} className="scroll-mt-24 overflow-hidden rounded-lg border border-border bg-background">
                <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="space-y-1">
                        <h3 className="text-sm font-medium">{t("tutors.myStudents")}
                            {!fetching && !studentsFailed && <span className="num ml-2 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">{teaching?.studentsCount ?? 0}</span>}</h3>
                        <p className="text-xs text-muted-foreground">{t("tutors.myStudentsHint")}</p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setStudentsDialogOpen(true)}
                    >
                        <Plus className="size-3.5" />
                        {t("tutors.addStudent")}
                    </Button>
                </div>
                <div className="grid gap-2 px-4 pb-3 sm:grid-cols-[minmax(0,1fr)_10rem]">
                    <Input type="search" value={search} placeholder={t("paging.find")} aria-label={t("paging.find")}
                        onChange={event => { setSearch(event.target.value); setPage(1) }} />
                    <NativeSelect aria-label={t("paging.last")} value={days}
                        onChange={event => { setDays(event.target.value); setPage(1) }}>
                        <option value="">{t("paging.anytime")}</option>
                        <option value="7">{t("paging.week")}</option>
                        <option value="30">{t("paging.month")}</option>
                        <option value="90">{t("paging.quarter")}</option>
                    </NativeSelect>
                </div>
                {fetching ? (
                    <div className="px-4 pb-4 text-sm text-muted-foreground">
                        {t("common.loading")}
                    </div>
                ) : studentsFailed ? <ErrorState onRetry={refresh} /> : (teaching?.students.length ?? 0) === 0 ? (
                    <div className="px-4 pb-4 text-sm text-muted-foreground">
                        {t(days || search ? "tutors.noStudentsFound" : "tutors.emptyStudents")}
                    </div>
                ) : (
                    <div className="divide-y divide-border px-4 pb-2">
                        {teaching?.students.map(({ student, lastInteractedAt }) => (
                            <div
                                key={student.id}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <Avatar className="size-8 shrink-0">
                                        <AvatarFallback>
                                            {getTutorInitials(student)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <div className="truncate text-sm font-medium">
                                            {formatTutorName(student)}
                                        </div>
                                        <div className="truncate text-xs text-muted-foreground">
                                            {student.tgUsername
                                                ? `@${student.tgUsername}`
                                                : lastInteractedAt
                                                    ? t("tutors.lastInteracted", {
                                                        date: new Date(lastInteractedAt).toLocaleDateString(getIntlLocale()),
                                                    })
                                                    : t("tutors.noUsername")}
                                        </div>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={t("v2.groups.remove")}
                                    onClick={() => onDeleteStudent(student.id)}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
                <Pagination className="px-4 pb-4" count={fetching || studentsFailed ? undefined : teaching?.studentsCount} page={page} onPage={next => {
                    setPage(next)
                    studentsPanel.current?.scrollIntoView({ block: "start" })
                }} />
            </section>

            {subjectsDialogOpen && <TutorSubjectsDialog
                isOpen={subjectsDialogOpen}
                setIsOpen={setSubjectsDialogOpen}
                subjects={allSubjects}
                selectedIds={selectedSubjectIds}
                isSaving={isLoading}
                onSave={onSaveSubjects}
            />}
            {offerDialogOpen && <TutorOfferDialog
                isOpen={offerDialogOpen}
                setIsOpen={(open) => {
                    setOfferDialogOpen(open)
                    if (!open) setEditingOffer(null)
                }}
                subjects={selectedSubjects}
                offer={editingOffer}
                onSubmit={onSubmitOffer}
            />}
            <TutorAddStudentsDialog
                isOpen={studentsDialogOpen}
                setIsOpen={setStudentsDialogOpen}
                onAdded={refresh}
            />
        </div>
    )
}
