"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group candy-btn inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none",
  {
    variants: {
      variant: {
        primary: "candy-btn-primary candy-btn-sweep",
        default: "candy-btn-primary candy-btn-sweep",
        secondary: "candy-btn-secondary",
        outline: "candy-btn-outline",
        ghost: "candy-btn-ghost",
        icon: "candy-btn-icon rounded-full",
        ai: "candy-btn-ai candy-btn-sweep",
        terracotta: "candy-btn-terracotta candy-btn-sweep",
        destructive: "candy-btn-destructive candy-btn-sweep",
      },
      size: {
        default: "h-9 rounded-xl px-4 py-2",
        sm: "h-8 rounded-xl px-3 text-xs",
        lg: "h-11 rounded-full px-6 text-sm",
        icon: "h-9 w-9 rounded-full p-0",
      },
      pill: {
        true: "rounded-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      pill: false,
    },
  }
);

type NativeButtonProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart"
>;

export interface ButtonProps
  extends NativeButtonProps,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  success?: boolean;
  effect?: "sparkle" | "compass" | "reset" | "arrow";
}

const effectClassMap: Record<NonNullable<ButtonProps["effect"]>, string> = {
  sparkle:
    "[&>svg]:transition-transform [&>svg]:duration-300 group-hover:[&>svg]:rotate-12 group-hover:[&>svg]:scale-110",
  compass:
    "[&>svg]:transition-transform [&>svg]:duration-300 group-hover:[&>svg]:rotate-[32deg] group-hover:[&>svg]:scale-105",
  reset:
    "[&>svg]:transition-transform [&>svg]:duration-500 [&>svg]:ease-out group-hover:[&>svg]:-rotate-180",
  arrow:
    "[&>svg:last-child]:transition-transform [&>svg:last-child]:duration-250 group-hover:[&>svg:last-child]:translate-x-0.5",
};

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      pill,
      asChild = false,
      loading = false,
      success = false,
      effect,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const isDisabled = Boolean(disabled || loading);
    const resolvedEffect =
      effect ?? (variant === "ai" ? "sparkle" : undefined);

    const classes = cn(
      buttonVariants({ variant, size, pill }),
      resolvedEffect ? effectClassMap[resolvedEffect] : "",
      success && "candy-btn-success",
      className
    );

    if (asChild) {
      return (
        <Slot className={classes} ref={ref} {...props}>
          {children}
        </Slot>
      );
    }

    const showStatusOverlay = loading || success;

    return (
      <motion.button
        ref={ref}
        className={classes}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        whileHover={
          !isDisabled && !prefersReducedMotion ? { y: -2 } : undefined
        }
        whileTap={
          !isDisabled && !prefersReducedMotion
            ? { scale: 0.97, y: 0 }
            : undefined
        }
        transition={{
          type: "spring",
          stiffness: 520,
          damping: 28,
          mass: 0.6,
        }}
        {...props}
      >
        {showStatusOverlay ? (
          <>
            <span
              className={cn(
                "inline-flex items-center justify-center gap-2 transition-opacity duration-150 pointer-events-none",
                (loading || success) && "opacity-0"
              )}
            >
              {children}
            </span>
            <span
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center gap-1.5"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <motion.span
                  initial={prefersReducedMotion ? false : { scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="inline-flex items-center gap-1 text-xs font-semibold"
                >
                  <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                </motion.span>
              )}
            </span>
          </>
        ) : (
          children
        )}
      </motion.button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
