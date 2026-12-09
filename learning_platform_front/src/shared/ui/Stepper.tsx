import { Check } from "lucide-react"
import { cn } from "@/shared/lib/utils"

export type Step = {
    id: number
    label: string
}

type StepperProps = {
    steps: Step[]
    currentStep: number
    onStepClick?: (step: number) => void
}

/** Completed steps are clickable; buttons are type="button" so they never submit a form. */
export function Stepper({ steps, currentStep, onStepClick }: StepperProps) {
    return (
        <ol className="flex w-full items-start">
            {steps.map((step, index) => {
                const completed = step.id < currentStep
                const active = step.id === currentStep
                return (
                    <li key={step.id} className={cn("flex flex-col items-center gap-1.5", index !== steps.length - 1 && "flex-1")}>
                        <div className="flex w-full items-center">
                            <button
                                type="button"
                                onClick={() => completed && onStepClick?.(step.id)}
                                disabled={!completed}
                                aria-current={active ? "step" : undefined}
                                aria-label={step.label}
                                className={cn(
                                    "z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                                    completed && "cursor-pointer border-primary bg-primary text-primary-foreground",
                                    active && "border-primary bg-background text-primary",
                                    !completed && !active && "border-border bg-background text-muted-foreground",
                                )}
                            >
                                {completed ? <Check className="size-4" /> : step.id}
                            </button>
                            {index !== steps.length - 1 && (
                                <div className={cn("h-0.5 flex-1", completed ? "bg-primary" : "bg-border")} />
                            )}
                        </div>
                        <span className={cn("hidden text-xs sm:block", active ? "font-semibold text-foreground" : "text-muted-foreground", index !== steps.length - 1 && "self-start")}>
                            {step.label}
                        </span>
                    </li>
                )
            })}
        </ol>
    )
}
