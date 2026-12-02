import React from "react";
import { Sparkles, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AIMode } from "@/types/career";

export function ModeBadge({ mode }: { mode: AIMode }) {
  if (mode === "live") {
    return (
      <Badge variant="success" className="font-medium">
        <Sparkles className="h-3 w-3" />
        Live AI Mode (Gemini)
      </Badge>
    );
  }
  return (
    <Badge variant="lime" className="font-medium">
      <Layers className="h-3 w-3" />
      Demo Mode (Sample AI)
    </Badge>
  );
}

export function LoadingCardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="surface-card rounded-xl p-5 space-y-3 animate-pulse">
      <div className="h-4 w-1/3 rounded-md bg-[var(--secondary)]" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="h-3 w-full rounded-md bg-[var(--secondary)] opacity-80"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="surface-stone rounded-xl p-8 text-center flex flex-col items-center gap-3">
      <div className="h-10 w-10 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--primary)]">
        {icon}
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="font-editorial text-lg font-medium text-[var(--foreground)]">
          {title}
        </h3>
        <p className="text-sm text-[var(--muted-foreground)]">{description}</p>
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
