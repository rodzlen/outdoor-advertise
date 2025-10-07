import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-button text-body-lg font-medium transition-colors duration-fast focus-visible:outline-none focus-visible:ring-focus focus-visible:ring-focus-neutral disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-neutral-800 text-white hover:bg-neutral-700",
        destructive:
          "bg-error text-white hover:bg-error/90",
        outline:
          "border border-neutral-200 bg-white hover:bg-neutral-50",
        secondary:
          "bg-neutral-50 text-neutral-600 hover:bg-neutral-100",
        ghost: "hover:bg-neutral-50",
        link: "text-neutral-800 underline-offset-4 hover:underline",
        primary:
          "bg-brand-primary text-white hover:bg-brand-primary-dark",
      },
      size: {
        default: "h-12 px-6",
        sm: "h-10 px-4 text-body-md",
        lg: "h-14 px-8 text-heading-xs",
        icon: "h-10 w-10",
        full: "w-full h-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
