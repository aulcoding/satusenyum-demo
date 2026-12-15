import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-body font-medium whitespace-nowrap transition-[translate,scale,background-color,border-color,color] duration-(--duration-hover) ease-snappy outline-none active:translate-y-px active:scale-(--motion-press-scale) active:duration-(--duration-press) pointer-fine:hover:-translate-y-px pointer-fine:active:translate-y-px disabled:active:translate-y-0 disabled:active:scale-100 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-glow pointer-fine:hover:bg-primary-hover pointer-fine:hover:text-primary-hover-foreground disabled:opacity-40 disabled:shadow-none",
        destructive:
          "bg-destructive text-destructive-foreground pointer-fine:hover:bg-destructive/90 focus-visible:ring-destructive/20",
        outline:
          "border border-border bg-card text-primary pointer-fine:hover:border-primary/40 pointer-fine:hover:bg-accent",
        secondary: "bg-secondary text-secondary-foreground pointer-fine:hover:bg-secondary/80",
        ghost: "pointer-fine:hover:bg-accent pointer-fine:hover:text-accent-foreground",
        // The donate call to action, orange as on alhijrahpeduli.com, with ink text (white on it is 2.1:1).
        cta: "bg-cta text-cta-foreground pointer-fine:hover:bg-cta-hover disabled:opacity-40",
        link: "text-primary underline-offset-4 pointer-fine:hover:underline",
        // On the deep green (`inverse`), where the outline variant's white card would glare.
        "ghost-inverse":
          "border border-inverse-foreground/40 text-inverse-foreground pointer-fine:hover:bg-inverse-foreground/10",
      },
      size: {
        default: "h-12 px-6 has-[>svg]:px-5",
        xs: "h-6 gap-1 px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        icon: "size-12",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  // An `if`, not upstream's ternary: this project's lint bans ternaries (DESIGN.md §5).
  let Comp: React.ElementType = "button";
  if (asChild) Comp = Slot.Root;

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
