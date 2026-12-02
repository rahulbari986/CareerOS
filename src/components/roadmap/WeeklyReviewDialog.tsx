"use client";

import React from "react";
import { ArrowRight, CalendarClock, CheckCircle2, Sparkles } from "lucide-react";
import type { CareerRoadmap, RoadmapTask } from "@/types/career";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

interface WeeklyReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roadmap: CareerRoadmap;
  onRescheduleOverdue: () => void;
  onAdjustWorkload: (hours: number) => void;
}

export function WeeklyReviewDialog({
  open,
  onOpenChange,
  roadmap,
  onRescheduleOverdue,
  onAdjustWorkload,
}: WeeklyReviewDialogProps) {
  const activeWeek = roadmap.currentWeekNumber ?? 1;
  const allWeeks = roadmap.phases.flatMap((p) => p.weeks);
  const completedTasks: RoadmapTask[] = [];
  const overdueTasks: RoadmapTask[] = [];
  const upcomingTasks: RoadmapTask[] = [];
  const improvedSkillsSet = new Set<string>();

  for (const wk of allWeeks) {
    for (const t of wk.tasks) {
      if (t.completed) {
        completedTasks.push(t);
        if (t.relatedSkill) improvedSkillsSet.add(t.relatedSkill);
      } else if (wk.weekNumber < activeWeek) {
        overdueTasks.push(t);
      } else if (wk.weekNumber === activeWeek || wk.weekNumber === activeWeek + 1) {
        upcomingTasks.push(t);
      }
    }
  }

  const nextPriority = overdueTasks[0] ?? upcomingTasks[0] ?? null;
  const budget = roadmap.weeklyHoursBudget ?? 9;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#246B50]" />
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              Weekly Review · Week {activeWeek}
            </span>
          </div>
          <DialogTitle className="font-editorial text-2xl">
            Progress Checkpoint for {roadmap.targetCareer}
          </DialogTitle>
          <DialogDescription>
            Review completed work, clear overdue tasks safely, and tune your weekly study budget.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Summary counts */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <p className="text-2xl font-semibold text-[#246B50] tabular-nums">
                {completedTasks.length}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">Completed</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <p className="text-2xl font-semibold text-[#D77B58] tabular-nums">
                {overdueTasks.length}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">Overdue</p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <p className="text-2xl font-semibold tabular-nums">
                {improvedSkillsSet.size}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                Skills Practiced
              </p>
            </div>
          </div>

          {/* Skills improved */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
              Skills Strengthened
            </h4>
            {improvedSkillsSet.size === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Complete any skill-linked task to record measurable skill progress.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {Array.from(improvedSkillsSet).map((skill) => (
                  <Badge key={skill} variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    {skill}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Completed & Overdue comparison */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border)] p-3.5 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#246B50]">
                What Was Completed
              </h4>
              {completedTasks.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">
                  No completed tasks recorded yet.
                </p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {completedTasks.slice(0, 5).map((t) => (
                    <li key={t.id} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#246B50] shrink-0 mt-0.5" />
                      <span>{t.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border)] p-3.5 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#D77B58]">
                Needs Attention ({overdueTasks.length} overdue)
              </h4>
              {overdueTasks.length === 0 ? (
                <p className="text-xs text-[var(--muted-foreground)]">
                  You have zero overdue tasks from earlier weeks.
                </p>
              ) : (
                <div className="space-y-2">
                  <ul className="space-y-1 text-xs">
                    {overdueTasks.slice(0, 4).map((t) => (
                      <li key={t.id} className="text-[var(--foreground)]">
                        • {t.title}
                      </li>
                    ))}
                  </ul>
                  <Button
                    type="button"
                    size="sm"
                    variant="terracotta"
                    className="w-full"
                    onClick={() => {
                      onRescheduleOverdue();
                    }}
                  >
                    <CalendarClock className="h-3.5 w-3.5" />
                    Move Overdue to Week {activeWeek}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Recommended Next Action */}
          {nextPriority && (
            <div className="surface-graphite rounded-xl p-4 space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider text-[#C8D98A] font-medium">
                Recommended Next Priority
              </p>
              <p className="text-sm font-medium text-[#F7F6F2] flex items-center gap-2">
                <ArrowRight className="h-4 w-4 text-[#C8D98A] shrink-0" />
                {nextPriority.title}
              </p>
              <p className="text-xs text-[#B6B9B0]">
                {nextPriority.estimatedMinutes} min · {nextPriority.description}
              </p>
            </div>
          )}

          {/* Workload Adjustment */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Weekly Study Workload Budget</span>
              <span className="font-semibold text-[#246B50] tabular-nums">
                {budget} hours / week
              </span>
            </div>
            <Slider
              value={[budget]}
              min={4}
              max={25}
              step={1}
              onValueChange={([v]) => onAdjustWorkload(v ?? budget)}
            />
            <p className="text-[11px] text-[var(--muted-foreground)]">
              Future AI roadmap regenerations adapt weekly task load to fit this budget.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
