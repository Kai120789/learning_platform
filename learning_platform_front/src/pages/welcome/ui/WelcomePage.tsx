import { Link } from "react-router-dom"
import { ArrowRight, BookOpen, CalendarCheck2, Check, ClipboardCheck, ExternalLink, LayoutPanelLeft, MessageCircle, PenLine, Users } from "lucide-react"
import { buttonVariants } from "@/shared/ui/buttonVariants"
import { useDocumentTitle } from "@/shared/lib/useDocumentTitle"
import { AvatarStack, ProgressRing, SubjectTag } from "@/shared/ui/ds"
import { Logo } from "@/widgets/appShell"

function ProductPreview() {
    return (
        <div className="relative mx-auto w-full max-w-[520px]" aria-hidden>
            <div className="absolute -top-6 -right-4 -left-4 h-full rounded-2xl bg-marker-soft dark:bg-marker-soft/60" />
            <div className="relative space-y-3 p-2">
                <div className="overflow-hidden rounded-2xl bg-brand text-brand-foreground shadow-lift">
                    <div className="space-y-3 p-6">
                        <span className="inline-flex h-7 items-center gap-2 rounded-full bg-marker px-3 text-[13px] font-semibold text-marker-foreground">
                            <span className="size-2 rounded-full bg-current" />Идёт сейчас
                        </span>
                        <p className="font-display text-[24px] leading-tight font-semibold">Профильная математика</p>
                        <p className="num text-sm text-brand-foreground/80">18:00–19:30 · Квадратные уравнения</p>
                        <div className="flex items-center gap-3 pt-1">
                            <AvatarStack size="xs" people={[{ id: 1, name: "Иван Петров" }, { id: 2, name: "Мария Козлова" }, { id: 3, name: "Олег Сидоров" }, { id: 4, name: "Дарья Лебедева" }]} />
                            <span className="ml-auto inline-flex h-10 items-center gap-2 rounded-[10px] bg-marker px-4 text-sm font-medium text-marker-foreground"><ExternalLink className="size-4" />Подключиться</span>
                        </div>
                    </div>
                    <div className="h-1.5 bg-[var(--subj-1)]" />
                </div>
                <div className="grid grid-cols-[1.3fr_1fr] gap-3">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-soft">
                        <p className="eyebrow mb-2">Домашнее задание</p>
                        <p className="font-medium leading-snug">Пробник ОГЭ, вариант 12</p>
                        <div className="mt-3 flex items-center gap-2"><SubjectTag id={1} title="Математика" size="sm" /><span className="text-xs font-medium text-[var(--status-warn-fg)]">сдать завтра</span></div>
                    </div>
                    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-4 shadow-soft">
                        <ProgressRing value={0.68} size={64} stroke={7}><span className="num">68%</span></ProgressRing>
                        <p className="text-center text-xs text-muted-foreground">готовность к ОГЭ</p>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default function WelcomePage() {
    useDocumentTitle("Подготовка к ОГЭ и ЕГЭ с репетитором")

    return (
        <div className="min-h-dvh bg-background">
            <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-6 px-5">
                    <Logo />
                    <nav className="ml-6 hidden items-center gap-6 text-sm text-muted-foreground md:flex" aria-label="Разделы лендинга">
                        <a href="#how" className="hover:text-foreground">Как это устроено</a>
                        <a href="#tutors" className="hover:text-foreground">Репетиторам</a>
                    </nav>
                    <div className="ml-auto flex items-center gap-2">
                        <Link to="/login" className={buttonVariants({ variant: "ghost" })}>Войти</Link>
                        <Link to="/register" className={buttonVariants({ className: "hidden sm:inline-flex" })}>Начать заниматься</Link>
                    </div>
                </div>
            </header>

            <main>
                <section className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 pt-14 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
                    <div className="animate-rise space-y-7">
                        <p className="eyebrow">Онлайн-школа и репетиторы · ОГЭ и ЕГЭ</p>
                        <h1 className="font-display text-[36px] leading-[1.08] font-semibold tracking-tight sm:text-[46px] lg:text-[52px]">
                            Готовимся к экзамену <span className="marker">спокойно</span> и по плану
                        </h1>
                        <p className="max-w-xl text-lg text-muted-foreground">
                            Занятия со звонком и общей доской, домашние задания с проверкой и прогресс до экзамена — в одном месте для ученика, репетитора и школы.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link to="/register" className={buttonVariants({ size: "lg" })}>Начать заниматься <ArrowRight className="size-4" /></Link>
                        </div>
                    </div>
                    <ProductPreview />
                </section>

                <section id="how" className="border-y border-border bg-card">
                    <div className="mx-auto max-w-[1200px] px-5 py-20">
                        <p className="eyebrow">Как это устроено</p>
                        <h2 className="mt-2 max-w-2xl font-display text-[26px] leading-tight font-semibold tracking-tight sm:text-[30px]">Всё, что происходит с учёбой, — на одном экране</h2>
                        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
                            {[
                                { icon: CalendarCheck2, n: "01", title: "Занятие", text: "Время, участники, звонок и доска. Ссылка на звонок видна заранее — никаких «скиньте ссылку в чат»." },
                                { icon: ClipboardCheck, n: "02", title: "Домашка", text: "Задание с дедлайном и файлами. Ученик сдаёт фото, репетитор принимает или возвращает с комментарием." },
                                { icon: BookOpen, n: "03", title: "Материалы", text: "Конспекты, записи занятий и варианты — в папках с доступом по группам." },
                            ].map((item) => (
                                <div key={item.n} className="bg-card p-8">
                                    <div className="flex items-center justify-between">
                                        <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground" aria-hidden><item.icon className="size-5" /></span>
                                        <span className="num text-sm text-muted-foreground">{item.n}</span>
                                    </div>
                                    <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
                                    <p className="mt-2 text-muted-foreground">{item.text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="tutors" className="mx-auto grid max-w-[1200px] gap-6 px-5 py-20 md:grid-cols-2">
                    <div className="rounded-2xl border border-border bg-card p-8 md:p-10">
                        <p className="eyebrow">Ученикам</p>
                        <h2 className="mt-2 font-display text-2xl font-semibold">Понятно, что делать сегодня</h2>
                        <ul className="mt-6 space-y-3">
                            {["Ближайшее занятие и кнопка «Подключиться» на главной", "Домашки с дедлайнами и оценками", "Прогресс по каждому предмету до экзамена", "Репетиторы по предмету и городу"].map((item) => (
                                <li key={item} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />{item}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="rounded-2xl bg-brand p-8 text-brand-foreground md:p-10">
                        <p className="font-mono text-[11px] tracking-[0.12em] uppercase opacity-70">Репетиторам</p>
                        <h2 className="mt-2 font-display text-2xl font-semibold">Меньше переписки — больше занятий</h2>
                        <ul className="mt-6 space-y-3">
                            {[
                                { icon: Users, text: "Группы, ученики и посещаемость" },
                                { icon: LayoutPanelLeft, text: "Расписание с повтором занятий и проверкой пересечений" },
                                { icon: PenLine, text: "Общая доска с отменой действий" },
                                { icon: MessageCircle, text: "Связь с учениками в Telegram" },
                            ].map((item) => (
                                <li key={item.text} className="flex gap-3"><item.icon className="mt-0.5 size-5 shrink-0 text-marker" aria-hidden />{item.text}</li>
                            ))}
                        </ul>
                    </div>
                </section>

            </main>

            <footer className="border-t border-border">
                <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground">
                    <Logo />
                    <p>© {new Date().getFullYear()} Learning. Подготовка к ОГЭ и ЕГЭ онлайн.</p>
                </div>
            </footer>
        </div>
    )
}
