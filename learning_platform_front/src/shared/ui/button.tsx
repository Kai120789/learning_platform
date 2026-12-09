import { Button as ButtonPrimitive } from "@base-ui/react/button"
import type { VariantProps } from "class-variance-authority"
import { buttonVariants, buttonVariantsBase } from "./buttonVariants"

function Button({
    className,
    variant = "default",
    size = "default",
    ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariantsBase>) {
    return (
        <ButtonPrimitive
            data-slot="button"
            className={buttonVariants({ variant, size, className })}
            {...props}
        />
    )
}

export { Button }
