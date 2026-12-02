import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[#246B50]/25 bg-[#246B50]/10 text-[#246B50] dark:border-[#348C6A]/35 dark:bg-[#348C6A]/15 dark:text-[#7CD3AF]",
        lime: "border-[#9CB450]/40 bg-[#C8D98A]/45 text-[#252923] dark:bg-[#C8D98A]/20 dark:text-[#DCE8AE]",
        terracotta:
          "border-[#D77B58]/35 bg-[#D77B58]/15 text-[#A54F30] dark:text-[#F09D7D]",
        success:
          "border-[#246B50]/30 bg-[#246B50]/12 text-[#1D5741] dark:text-[#7CD3AF]",
        warning:
          "border-[#D77B58]/35 bg-[#D77B58]/15 text-[#A54F30] dark:text-[#F09D7D]",
        destructive:
          "border-rose-600/30 bg-rose-600/10 text-rose-800 dark:text-rose-300",
        outline:
          "border-[var(--border)] bg-[var(--secondary)] text-[var(--muted-foreground)]",
        graphite:
          "border-[#252923]/20 bg-[#252923] text-[#F7F6F2] dark:border-[#DEDED6]/20",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
