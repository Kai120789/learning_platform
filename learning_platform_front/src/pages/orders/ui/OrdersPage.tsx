import { useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { differenceInCalendarDays, format } from "date-fns"
import { ru } from "date-fns/locale"
import { Send, ShoppingBag } from "lucide-react"
import { useAppDispatch, useAppSelector } from "@/app/providers/storeProvider/hooks/hooks"
import { getUserFullData, useCanEdit } from "@/entities/user"
import { notificationActions } from "@/features/notifications"
import { orders as seed, type Order, type OrderStatus } from "@/shared/demo/extras"
import { cn } from "@/shared/lib/utils"
import { Button } from "@/shared/ui/button"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { PageContainer, PageHeader } from "@/shared/ui/PageHeader"
import { EmptyState } from "@/shared/ui/States"
import { PersonAvatar, PreviewNote, SubjectTag, Tabs } from "@/shared/ui/ds"

const steps: { id: OrderStatus; label: string }[] = [
    { id: "agreed", label: "Договорились" },
    { id: "in_progress", label: "В работе" },
    { id: "review", label: "На проверке" },
    { id: "done", label: "Выполнен" },
]

const statusChip: Record<OrderStatus, { label: string; cls: string }> = {
    agreed: { label: "Договорились", cls: "bg-[var(--status-info-bg)] text-[var(--status-info-fg)]" },
    in_progress: { label: "В работе", cls: "bg-[var(--status-warn-bg)] text-[var(--status-warn-fg)]" },
    review: { label: "Ждёт приёмки", cls: "bg-accent text-accent-foreground" },
    done: { label: "Выполнен", cls: "bg-[var(--status-ok-bg)] text-[var(--status-ok-fg)]" },
    cancelled: { label: "Отменён", cls: "bg-[var(--status-muted-bg)] text-[var(--status-muted-fg)]" },
}

type Tab = "active" | "done" | "all"

export default function OrdersPage() {
    const dispatch = useAppDispatch()
    const canEdit = useCanEdit()
    const myId = useAppSelector(getUserFullData)?.user.userID
    const [params, setParams] = useSearchParams()
    const [items, setItems] = useState(seed)
    const tab = (params.get("tab") as Tab) || "active"

    const mine = items.filter((order) => (canEdit ? order.tutorId === myId : order.studentId === myId) || (!canEdit ? false : myId === 100))
    const isActive = (order: Order) => order.status !== "done" && order.status !== "cancelled"
    const visible = mine.filter((order) => tab === "all" || (tab === "active" ? isActive(order) : !isActive(order)))
    const earned = mine.filter((order) => order.status === "done").reduce((sum, order) => sum + order.price, 0)

    const move = (order: Order, status: OrderStatus, message: string) => {
        setItems((list) => list.map((item) => (item.id === order.id ? { ...item, status } : item)))
        dispatch(notificationActions.addNotification({ message, type: status === "cancelled" ? "info" : "success" }))
    }

    const actionsFor = (order: Order) => {
        if (canEdit) {
            if (order.status === "agreed") return <Button size="sm" onClick={() => move(order, "in_progress", "Заказ взят в работу")}>Взять в работу</Button>
            if (order.status === "in_progress") return <Button size="sm" onClick={() => move(order, "review", "Работа отправлена ученику на приёмку")}>Сдать работу</Button>
        } else {
            if (order.status === "review") return <Button size="sm" onClick={() => move(order, "done", "Заказ выполнен. Спасибо!")}>Принять</Button>
            if (order.status === "agreed") return <Button size="sm" variant="outline" onClick={() => move(order, "cancelled", "Заказ отменён")}>Отменить</Button>
        }
        return null
    }

    return (
        <PageContainer>
            <PageHeader
                title="Заказы"
                description={canEdit ? "Разовые задачи, о которых вы договорились с учениками через «Предложения»." : "Разовые задачи, которые вы заказали у репетиторов."}
                actions={<><PreviewNote /><Link to="/services" className={buttonVariants({ variant: "outline" })}>К предложениям</Link></>}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                    { label: "Активные", value: mine.filter(isActive).length },
                    { label: "Ждут приёмки", value: mine.filter((order) => order.status === "review").length },
                    { label: canEdit ? "Заработано за месяц" : "Потрачено за месяц", value: `${earned.toLocaleString("ru-RU")} ₽` },
                ].map((stat) => (
                    <div key={stat.label} className="rounded-xl border border-border bg-card px-5 py-4">
                        <p className="num text-2xl font-semibold">{stat.value}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{stat.label}</p>
                    </div>
                ))}
            </div>

            <Tabs<Tab>
                label="Статус заказов"
                value={tab}
                onChange={(id) => setParams(id === "active" ? {} : { tab: id }, { replace: true })}
                items={[
                    { id: "active", label: "Активные", count: mine.filter(isActive).length },
                    { id: "done", label: "Завершённые", count: mine.filter((order) => !isActive(order)).length },
                    { id: "all", label: "Все", count: mine.length },
                ]}
            />

            {visible.length === 0 ? (
                <EmptyState
                    icon={<ShoppingBag />}
                    title={tab === "active" ? "Активных заказов нет" : "Здесь пока пусто"}
                    description={canEdit ? "Откликайтесь на запросы учеников в «Предложениях»." : "Найдите разовую помощь в «Предложениях»."}
                    action={<Link to="/services" className={buttonVariants()}>Открыть предложения</Link>}
                />
            ) : (
                <ul className="space-y-3">
                    {visible.map((order) => {
                        const other = canEdit ? { id: order.studentId, name: order.student, role: "Ученик" } : { id: order.tutorId, name: order.tutor, role: "Репетитор" }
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
                                            <span className={cn(overdue && "font-medium text-destructive")}>срок {format(new Date(order.deadline), "d MMMM", { locale: ru })}{overdue ? " · просрочен" : ""}</span>
                                            <span className="num font-semibold text-foreground">{order.price.toLocaleString("ru-RU")} ₽</span>
                                        </div>
                                    </div>
                                    {order.status !== "cancelled" && (
                                        <ol className="flex items-center gap-1.5 lg:w-72" aria-label={`Этап: ${statusChip[order.status].label}`}>
                                            {steps.map((step, index) => (
                                                <li key={step.id} className="flex-1" title={step.label}>
                                                    <span className={cn("block h-1.5 rounded-full", index <= stepIndex ? "bg-primary" : "bg-secondary")} />
                                                    <span className={cn("mt-1 block truncate text-[11px]", index === stepIndex ? "font-medium text-foreground" : "text-muted-foreground")}>{step.label}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    )}
                                    <div className="flex shrink-0 items-center gap-2">
                                        <a href="https://t.me/" target="_blank" rel="noreferrer" aria-label={`Написать ${other.name}`} className={buttonVariants({ variant: "outline", size: "icon-sm" })}><Send className="size-4" /></a>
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
