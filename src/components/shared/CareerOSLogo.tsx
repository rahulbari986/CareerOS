import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function CareerOSLogo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 overflow-hidden rounded-lg border border-black/15 dark:border-white/15 bg-[#11241B] shadow-xs",
        className
      )}
      style={{ width: size, height: size }}
    >
      <Image
        src="/careeros-icon.jpg"
        alt="CareerOS icon"
        width={size}
        height={size}
        sizes={`${size}px`}
        className="h-full w-full object-cover"
        priority
      />
    </span>
  );
}
