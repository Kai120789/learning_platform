import { subjectLabel, subjectTitle } from "@/entities/subject/lib/subjectLabel"
import { getDateLocale } from "@/shared/lib/dateLocale"
import { getIntlLocale } from "@/shared/lib/dateLocale"
import { translate } from "@/shared/lib/translate"
import { useTranslation } from "react-i18next"
import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { format, formatDistanceToNowStrict } from "date-fns"
import { CalendarClock, MessageSquare, Plus, Search, Star } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getSubjects } from "@/entities/subject"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { getSampleListings, type Listing, type ListingKind } from "@/shared/demo/extras"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/Dialog"
import { Input } from "@/shared/ui/Input"
import { NativeSelect } from "@/shared/ui/NativeSelect"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState } from "@/shared/ui/States"
import { Textarea } from "@/shared/ui/Textarea"
import { PersonAvatar, PreviewNote, SubjectTag, Tabs } from "@/shared/ui/ds"

type Tab = "requests" | "offers" | "mine"

function formatPrice(price: number, mode: Listing["priceMode"] = "fixed") {
    const value = `${price.toLocaleString(getIntlLocale())} ₽`
    return mode === "from" ? translate("interface.services.from", { v1: value }) : mode === "upto" ? translate("interface.services.until", { v1: value }) : value
}

function CreateListingDialog({ open, onOpenChange, kind, onCreate }: { open: boolean; onOpenChange: (open: boolean) => void; kind: ListingKind; onCreate: (item: Listing) => void }) {
    const { t } = useTranslation()
    const subjects = useAppSelector(getSubjects) ?? []
    const user = useAppSelector(getUserFullData)
    const [title, setTitle] = useState("")
    const [subjectId, setSubjectId] = useState("")
    const [price, setPrice] = useState("")
    const [deadline, setDeadline] = useState("")
    const [text, setText] = useState("")
    const [errors, setErrors] = useState<Record<string, string>>({})
    const isRequest = kind === "request"

    const submit = (event: React.FormEvent) => {
        event.preventDefault()
        const next: Record<string, string> = {}
        if (!title.trim()) next.title = t("interface.services.brieflyDescribeTheTask")
        if (!subjectId) next.subject = t("interface.services.chooseASubject")
        if (!Number(price)) next.price = t("interface.services.enterAnAmount")
        setErrors(next)
        if (Object.keys(next).length) return
        const subject = subjects.find((item) => String(item.id) === subjectId)!
        onCreate({
            id: Date.now(), kind, title: title.trim(), description: text.trim() || t("interface.services.noDescription"),
            subjectId: subject.id, subject: subjectTitle(subject.title), price: Number(price), priceMode: isRequest ? "upto" : "fixed",
            deadline: deadline ? new Date(`${deadline}T20:00:00`).toISOString() : new Date(Date.now() + 3 * 86_400_000).toISOString(),
            authorId: user?.user.userID ?? 0, author: [user?.userInfo.name, user?.userInfo.surname].filter(Boolean).join(" "),
            authorRole: isRequest ? "STUDENT" : "TUTOR", responses: 0, createdAt: new Date().toISOString(),
        })
        onOpenChange(false)
        setTitle(""); setText(""); setPrice(""); setSubjectId(""); setDeadline("")
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{isRequest ? t("interface.services.newRequest") : t("interface.services.newOffer")}</DialogTitle>
                    <DialogDescription>
                        {isRequest ? t("interface.services.describeTheTaskAndTutorsCan") : t("interface.services.offerOneOffHelpWithGrading")}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={submit} noValidate className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="ls-title" className="text-sm font-medium">{isRequest ? t("interface.services.whatDoYouNeedHelpWith") : t("interface.services.whatAreYouOffering")}</label>
                        <Input id="ls-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={Boolean(errors.title)} placeholder={isRequest ? t("interface.services.exampleReviewAnAlgebraTest") : t("interface.services.exampleGradeAPracticeExamUsing")} />
                        {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-1.5 sm:col-span-3">
                            <label htmlFor="ls-subject" className="text-sm font-medium">{t("interface.services.subject")}</label>
                            <NativeSelect id="ls-subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} aria-invalid={Boolean(errors.subject)}>
                                <option value="" disabled>{t("interface.services.select")}</option>
                                {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subjectLabel(subject)}</option>)}
                            </NativeSelect>
                            {errors.subject && <p className="text-xs text-destructive">{errors.subject}</p>}
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <label htmlFor="ls-price" className="text-sm font-medium">{isRequest ? t("interface.services.budgetLimit") : t("interface.services.price")}</label>
                            <Input id="ls-price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} aria-invalid={Boolean(errors.price)} placeholder="1500" />
                            {errors.price && <p className="text-xs text-destructive">{errors.price}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="ls-deadline" className="text-sm font-medium">{t("interface.services.deadline")}</label>
                            <Input id="ls-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <label htmlFor="ls-text" className="text-sm font-medium">{t("interface.services.details")}<span className="font-normal text-muted-foreground">{t("interface.services.optional")}</span></label>
                        <Textarea id="ls-text" value={text} onChange={(e) => setText(e.target.value)} className="min-h-24" placeholder={isRequest ? t("interface.services.gradeNumberOfProblemsAndType") : t("interface.services.whatSIncludedFormatAndTurnaround")} />
                    </div>
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t("interface.services.cancel")}</Button>
                        <Button type="submit">{t("interface.services.publish")}</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default function ServicesPage() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const myId = useAppSelector(getUserFullData)?.user.userID
    const subjects = useAppSelector(getSubjects) ?? []
    const [params, setParams] = useSearchParams()
    const [created, setCreated] = useState<Listing[]>([])
    const [responses, setResponses] = useState<Record<number, number>>({})
    const items = [...created, ...getSampleListings(t)].map(item => ({
        ...item,
        responses: item.responses + (responses[item.id] ?? 0),
    }))
    const [responded, setResponded] = useState<number[]>([])
    const [createOpen, setCreateOpen] = useState(false)
    const tab = (params.get("tab") as Tab) || (canEdit ? "requests" : "offers")
    const subject = params.get("subject") ?? ""
    const query = params.get("q") ?? ""
    const ownKind: ListingKind = canEdit ? "offer" : "request"

    const set = (key: string, value: string) => {
        const next = new URLSearchParams(params)
        if (value) next.set(key, value)
        else next.delete(key)
        setParams(next, { replace: true })
    }

    const visible = useMemo(() => items.filter((item) => {
        if (tab === "mine" ? item.authorId !== myId : item.kind !== (tab === "requests" ? "request" : "offer")) return false
        if (subject && String(item.subjectId) !== subject) return false
        if (query && !`${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase())) return false
        return true
    }), [items, tab, subject, query, myId])

    const respond = (item: Listing) => {
        setResponded((list) => [...list, item.id])
        setResponses(previous => ({ ...previous, [item.id]: (previous[item.id] ?? 0) + 1 }))
        dispatch(notificationActions.addNotification({
            message: item.kind === "request" ? t("interface.services.responseSentCanSeeItIn", { v1: item.author }) : t("interface.services.orderCreatedWillConfirmItWithin", { v1: item.author }),
            type: "success",
        }))
    }

    return (
        <PageContainer>
            <PageHeader
                title={t("interface.services.listings")}
                description={t("interface.services.getOneOffHelpReviewingA")}
                actions={<><PreviewNote /><Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{canEdit ? t("interface.services.offerAService") : t("interface.services.postARequest")}</Button></>}
            />

            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <Tabs<Tab>
                    label={t("interface.services.listingType")}
                    value={tab}
                    onChange={(id) => set("tab", id)}
                    items={[
                        { id: "requests", label: t("interface.services.studentRequests"), count: items.filter((item) => item.kind === "request").length },
                        { id: "offers", label: t("interface.services.tutorOffers"), count: items.filter((item) => item.kind === "offer").length },
                        { id: "mine", label: t("interface.services.mine"), count: items.filter((item) => item.authorId === myId).length },
                    ]}
                    className="flex-1"
                />
                <div className="grid grid-cols-1 gap-2 sm:flex">
                    <label className="relative block min-w-0 sm:w-64">
                        <span className="sr-only">{t("interface.services.search")}</span>
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                        <Input value={query} onChange={(e) => set("q", e.target.value)} placeholder={t("interface.services.search")} className="pl-9" />
                    </label>
                    <NativeSelect aria-label={t("interface.services.subject")} value={subject} onChange={(e) => set("subject", e.target.value)} containerClassName="sm:w-52">
                        <option value="">{t("interface.services.allSubjects")}</option>
                        {subjects.map((item) => <option key={item.id} value={item.id}>{subjectLabel(item)}</option>)}
                    </NativeSelect>
                </div>
            </div>

            {visible.length === 0 ? (
                <EmptyState
                    title={tab === "mine" ? t("interface.services.youHavenTPostedAnythingYet") : t("interface.services.noMatchesFound")}
                    description={tab === "mine" ? (canEdit ? t("interface.services.offerAOneOffServiceSuch") : t("interface.services.describeYourTaskSoTutorsCan")) : t("interface.services.tryADifferentSubjectOrClear")}
                    action={tab === "mine" ? <Button onClick={() => setCreateOpen(true)}><Plus className="size-4" />{canEdit ? t("interface.services.offerAService") : t("interface.services.postARequest")}</Button> : undefined}
                />
            ) : (
                <ul className="grid gap-3 md:grid-cols-2 [&>*]:min-w-0">
                    {visible.map((item) => {
                        const mine = item.authorId === myId
                        const done = responded.includes(item.id)
                        const canAct = !mine && (item.kind === "request" ? canEdit : !canEdit)
                        return (
                            <li key={item.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", item.kind === "request" ? "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]" : "bg-accent text-accent-foreground")}>
                                        {item.kind === "request" ? t("interface.services.request") : t("interface.services.offer")}
                                    </span>
                                    <SubjectTag id={item.subjectId} title={item.subject} size="sm" />
                                    <span className="ml-auto text-xs text-muted-foreground">{formatDistanceToNowStrict(new Date(item.createdAt), { locale: getDateLocale(), addSuffix: true })}</span>
                                </div>
                                <h2 className="mt-3 text-[17px] leading-snug font-semibold">{item.title}</h2>
                                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
                                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                                    <span className="num text-lg font-semibold">{formatPrice(item.price, item.priceMode)}</span>
                                    <span className="inline-flex items-center gap-1.5 text-muted-foreground"><CalendarClock className="size-4" aria-hidden />{item.kind === "request" ? t("interface.services.neededBy") : t("interface.services.dueBy")} {format(new Date(item.deadline), "d MMMM", { locale: getDateLocale() })}</span>
                                    <span className="inline-flex items-center gap-1.5 text-muted-foreground"><MessageSquare className="size-4" aria-hidden />{item.responses} {item.kind === "request" ? t("interface.services.responses") : t("interface.services.orders")}</span>
                                </div>
                                <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
                                    <PersonAvatar name={item.author} id={item.authorId} size="sm" />
                                    <div className="min-w-0 flex-1">
                                        {item.authorRole === "TUTOR"
                                            ? <Link to={`/tutors/${item.authorId}`} className="block truncate text-sm font-medium hover:text-primary">{item.author}</Link>
                                            : <p className="truncate text-sm font-medium">{item.author}</p>}
                                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                            {item.authorRole === "TUTOR" ? t("interface.services.tutor") : t("interface.services.student")}
                                            {item.rating ? <><Star className="size-3 fill-[var(--warning)] text-[var(--warning)]" aria-hidden />{item.rating.toLocaleString(getIntlLocale())}</> : null}
                                        </p>
                                    </div>
                                    {mine ? (
                                        <Link to="/orders" className="text-sm font-medium text-primary hover:underline">{t("interface.services.responses2")}{item.responses})</Link>
                                    ) : canAct ? (
                                        <Button size="sm" variant={done ? "outline" : "default"} disabled={done} onClick={() => respond(item)}>
                                            {done ? (item.kind === "request" ? t("interface.services.responseSent") : t("interface.services.ordered")) : item.kind === "request" ? t("interface.services.respond") : t("interface.services.order")}
                                        </Button>
                                    ) : null}
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}

            <CreateListingDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                kind={ownKind}
                onCreate={(item) => {
                    setCreated((list) => [item, ...list])
                    set("tab", "mine")
                    dispatch(notificationActions.addNotification({ message: item.kind === "request" ? t("interface.services.requestPostedTutorsCanNowRespond") : t("interface.services.offerPublished"), type: "success" }))
                }}
            />
        </PageContainer>
    )
}
