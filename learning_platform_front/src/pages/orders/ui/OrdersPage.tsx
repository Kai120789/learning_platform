import { getDateLocale } from "@/shared/lib/dateLocale"
import { getIntlLocale } from "@/shared/lib/dateLocale"
import { translate } from "@/shared/lib/translate"
import { useTranslation } from "react-i18next"
import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { differenceInCalendarDays, format } from "date-fns"
import { Send, ShoppingBag } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { getSampleOrders, type Order, type OrderStatus } from "@/shared/demo/extras"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState } from "@/shared/ui/States"
import { PersonAvatar, PreviewNote, SubjectTag, Tabs } from "@/shared/ui/ds"

const steps: { id: OrderStatus; label: string }[] = [
    { id: "agreed", get label() { return translate("interface.orders.agreed") } },
    { id: "in_progress", get label() { return translate("interface.orders.inProgress") } },
    { id: "review", get label() { return translate("interface.orders.forReview") } },
    { id: "done", get label() { return translate("interface.orders.completed") } },
]

const statusChip: Record<OrderStatus, { label: string; cls: string }> = {
    agreed: { get label() { return translate("interface.orders.agreed") }, cls: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]" },
    in_progress: { get label() { return translate("interface.orders.inProgress") }, cls: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]" },
    review: { get label() { return translate("interface.orders.awaitingApproval") }, cls: "bg-accent text-accent-foreground" },
    done: { get label() { return translate("interface.orders.completed") }, cls: "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]" },
    cancelled: { get label() { return translate("interface.orders.canceled") }, cls: "bg-[var(--status-muted-bg)] text-[var(--status-muted-fg)]" },
}

type Tab = "active" | "done" | "all"

export default function OrdersPage() {
    const { t } = useTranslation()
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const myId = useAppSelector(getUserFullData)?.user.userID
    const [params, setParams] = useSearchParams()
    const [updatedStatuses, setUpdatedStatuses] = useState<Record<number, OrderStatus>>({})
    const items = getSampleOrders(t).map(order => ({
        ...order,
        status: updatedStatuses[order.id] ?? order.status,
    }))
    const tab = (params.get("tab") as Tab) || "active"

    const mine = items.filter((order) => (canEdit ? order.tutorId === myId : order.studentId === myId) || (!canEdit ? false : myId === 100))
    const isActive = (order: Order) => order.status !== "done" && order.status !== "cancelled"
    const visible = mine.filter((order) => tab === "all" || (tab === "active" ? isActive(order) : !isActive(order)))
    const earned = mine.filter((order) => order.status === "done").reduce((sum, order) => sum + order.price, 0)

    const move = (order: Order, status: OrderStatus, message: string) => {
        setUpdatedStatuses(previous => ({ ...previous, [order.id]: status }))
        dispatch(notificationActions.addNotification({ message, type: status === "cancelled" ? "info" : "success" }))
    }

    const actionsFor = (order: Order) => {
        if (canEdit) {
            if (order.status === "agreed") return <Button size="sm" onClick={() => move(order, "in_progress", t("interface.orders.workStarted"))}>{t("interface.orders.startWork")}</Button>
            if (order.status === "in_progress") return <Button size="sm" onClick={() => move(order, "review", t("interface.orders.submittedToTheStudentForApproval"))}>{t("interface.orders.submitWork")}</Button>
        } else {
            if (order.status === "review") return <Button size="sm" onClick={() => move(order, "done", t("interface.orders.orderCompletedThankYou"))}>{t("interface.orders.accept")}</Button>
            if (order.status === "agreed") return <Button size="sm" variant="outline" onClick={() => move(order, "cancelled", t("interface.orders.orderCanceled"))}>{t("interface.orders.cancel")}</Button>
        }
        return null
    }

    return (
        <PageContainer>
            <PageHeader
                title={t("interface.orders.orders")}
                description={canEdit ? t("interface.orders.oneOffJobsYouArrangedWith") : t("interface.orders.oneOffJobsYouOrderedFrom")}
                actions={<><PreviewNote /><Link to="/services" className={buttonVariants({ variant: "outline" })}>{t("interface.orders.browseListings")}</Link></>}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                    { label: t("interface.orders.active"), value: mine.filter(isActive).length },
                    { label: t("interface.orders.awaitingApproval2"), value: mine.filter((order) => order.status === "review").length },
                    { label: canEdit ? t("interface.orders.earnedThisMonth") : t("interface.orders.spentThisMonth"), value: `${earned.toLocaleString(getIntlLocale())} ₽` },
                ].map((stat) => (
                    <div key={stat.label} className="rounded-xl border border-border bg-card px-5 py-4">
                        <p className="num text-2xl font-semibold">{stat.value}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{stat.label}</p>
                    </div>
                ))}
            </div>

            <Tabs<Tab>
                label={t("interface.orders.orderStatus")}
                value={tab}
                onChange={(id) => setParams(id === "active" ? {} : { tab: id }, { replace: true })}
                items={[
                    { id: "active", label: t("interface.orders.active"), count: mine.filter(isActive).length },
                    { id: "done", label: t("interface.orders.completed2"), count: mine.filter((order) => !isActive(order)).length },
                    { id: "all", label: t("interface.orders.seeAll"), count: mine.length },
                ]}
            />

            {visible.length === 0 ? (
                <EmptyState
                    icon={<ShoppingBag />}
                    title={tab === "active" ? t("interface.orders.noActiveOrders") : t("interface.orders.nothingHereYet")}
                    description={canEdit ? t("interface.orders.respondToStudentRequestsInListings") : t("interface.orders.findOneOffHelpInListings")}
                    action={<Link to="/services" className={buttonVariants()}>{t("interface.orders.openListings")}</Link>}
                />
            ) : (
                <ul className="space-y-3">
                    {visible.map((order) => {
                        const other = canEdit ? { id: order.studentId, name: order.student, role: t("interface.orders.student") } : { id: order.tutorId, name: order.tutor, role: t("interface.orders.tutor") }
                        const stepIndex = steps.findIndex((step) => step.id === order.status)
                        const days = differenceInCalendarDays(new Date(order.deadline), new Date())
                        const overdue = days < 0 && isActive(order)
                        return (
                            <li key={order.id} className="rounded-xl border border-border bg-card p-5">
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", statusChip[order.status].cls)}>{statusChip[order.status].label}</span>
                                            <SubjectTag id={order.subjectId} title={order.subject} size="sm" />
                                            <span className="num text-xs text-muted-foreground">№ {order.id}</span>
                                        </div>
                                        <h2 className="mt-2 text-[16px] font-semibold">{order.title}</h2>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
                                            <span className="inline-flex items-center gap-2 text-foreground"><PersonAvatar name={other.name} id={other.id} size="xs" />{other.name}<span className="text-muted-foreground">· {other.role}</span></span>
                                            <span className={cn(overdue && "font-medium text-destructive")}>{t("interface.orders.due")}{format(new Date(order.deadline), "d MMMM", { locale: getDateLocale() })}{overdue ? t("interface.orders.overdue") : ""}</span>
                                            <span className="num font-semibold text-foreground">{order.price.toLocaleString(getIntlLocale())} ₽</span>
                                        </div>
                                    </div>
                                    {order.status !== "cancelled" && (
                                        <ol className="flex items-center gap-1.5 lg:w-72" aria-label={t("interface.orders.stage", { v1: statusChip[order.status].label })}>
                                            {steps.map((step, index) => (
                                                <li key={step.id} className="flex-1" title={step.label}>
                                                    <span className={cn("block h-1.5 rounded-full", index <= stepIndex ? "bg-primary" : "bg-secondary")} />
                                                    <span className={cn("mt-1 block truncate text-[11px]", index === stepIndex ? "font-medium text-foreground" : "text-muted-foreground")}>{step.label}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    )}
                                    <div className="flex shrink-0 items-center gap-2">
                                        <a href="https://t.me/" target="_blank" rel="noreferrer" aria-label={t("interface.orders.message", { v1: other.name })} className={buttonVariants({ variant: "outline", size: "icon-sm" })}><Send className="size-4" /></a>
                                        {actionsFor(order)}
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
        </PageContainer>
    )
}
