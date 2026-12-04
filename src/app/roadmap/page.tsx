"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardList,
  Clock,
  FolderKanban,
  Info,
  Map,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, CareerRoadmap, RoadmapTask } from "@/types/career";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  EmptyState,
  LoadingCardSkeleton,
} from "@/components/shared/StatusStates";
import { ProfileEmptyGate } from "@/components/shared/ProfileRequiredBanner";
import { TaskDetailsDialog } from "@/components/roadmap/TaskDetailsDialog";
import { AddPersonalTaskDialog } from "@/components/roadmap/AddPersonalTaskDialog";
import { WeeklyReviewDialog } from "@/components/roadmap/WeeklyReviewDialog";
import { cn } from "@/lib/utils";

export default function RoadmapWorkspacePage() {
  const {
    state,
    metrics,
    isHydrated,
    isProfileSet,
    setRoadmap,
    toggleRoadmapTask,
    addPersonalRoadmapTask,
    editRoadmapTask,
    deleteRoadmapTask,
    rescheduleOverdueTasks,
    setActiveRoadmapWeek,
    adjustWeeklyHoursBudget,
    addRecommendation,
  } = useCareerOS();

  const roadmap = state.roadmap;
  const activeWeekNumber = metrics.currentWeekNumber;

  const [selectedWeekNum, setSelectedWeekNum] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [missingPrompt, setMissingPrompt] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const [detailTask, setDetailTask] = useState<RoadmapTask | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const allWeeks = useMemo(
    () => roadmap?.phases.flatMap((p) => p.weeks) ?? [],
    [roadmap]
  );

  const viewedWeekNumber = selectedWeekNum ?? activeWeekNumber;
  const viewedWeek = useMemo(
    () =>
      allWeeks.find((w) => w.weekNumber === viewedWeekNumber) ??
      allWeeks[0] ??
      null,
    [allWeeks, viewedWeekNumber]
  );

  const remainingHours = Math.round((metrics.remainingMinutes / 60) * 10) / 10;

  async function handleGenerateRoadmap() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setMissingPrompt(null);
    setActionFeedback(null);

    try {
      const res = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          weeklyHoursBudget: state.roadmap?.weeklyHoursBudget ?? 9,
          preserveCompleted: true,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        roadmap?: CareerRoadmap | null;
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate 90-day roadmap.");
      }

      if (data.insufficientContext) {
        setMissingPrompt(
          data.missingInformationPrompt ||
            "Please add at least 2 skills and select a target career goal."
        );
        return;
      }

      if (!data.roadmap) {
        throw new Error("Roadmap endpoint returned empty roadmap data.");
      }

      setRoadmap(data.roadmap);
      setSelectedWeekNum(data.roadmap.currentWeekNumber ?? 1);

      if (data.notice) {
        setNotice(data.notice);
      }

      addRecommendation({
        id: `rec-roadmap-${data.roadmap.targetCareer.toLowerCase().replace(/\s+/g, "-")}`,
        title: `90-Day Roadmap Ready: ${data.roadmap.targetCareer}`,
        summary: `${data.roadmap.phases.reduce((s, p) => s + p.weeks.length, 0)} weekly milestones scheduled (~${data.roadmap.weeklyHoursBudget ?? 9} hrs/week) targeting your top skill gaps.`,
        actionLabel: "Open Week 1 Plan",
        actionRoute: "/roadmap",
        createdAt: "",
        mode: data.roadmap.mode,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to generate roadmap."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleRescheduleOverdue() {
    const moved = rescheduleOverdueTasks(activeWeekNumber);
    if (moved > 0) {
      setSelectedWeekNum(activeWeekNumber);
      setActionFeedback(
        `Moved ${moved} unfinished task(s) from earlier weeks into Week ${activeWeekNumber} without losing completed work.`
      );
    } else {
      setActionFeedback("No overdue tasks to reschedule.");
    }
  }

  return (
    <div className="space-y-6">
      {/* A. Roadmap Overview Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <Map className="h-3.5 w-3.5 text-[#246B50]" />
              90-Day Adaptive Career Roadmap
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            {state.profile.careerGoal || "Your Career Roadmap"}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            {roadmap?.startDate && roadmap?.targetEndDate
              ? `${roadmap.startDate} → ${roadmap.targetEndDate}`
              : "90-day structured progression"}{" "}
            · {roadmap?.weeklyHoursBudget ?? 9} hrs/week pace · Active: Week{" "}
            {activeWeekNumber} of {allWeeks.length || 13}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {roadmap && (
            <Button
              variant="outline"
              size="sm"
              pill
              onClick={() => setReviewOpen(true)}
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              Weekly Review
            </Button>
          )}
          <Button
            variant="ai"
            pill
            effect="reset"
            loading={loading}
            onClick={() => void handleGenerateRoadmap()}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {roadmap?.isOutdated ? "Adapt Roadmap" : "Regenerate AI Roadmap"}
          </Button>
        </div>
      </header>

      {isHydrated && !isProfileSet ? (
        <ProfileEmptyGate moduleName="90-Day Adaptive Career Roadmap" />
      ) : (
        <>

      {/* Outdated / Goal-Changed Banner */}
      {roadmap?.isOutdated && (
        <div className="rounded-xl border border-[#D77B58]/45 bg-[#D77B58]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#A54F30] dark:text-[#F09D7D]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {roadmap.outdatedReason ||
                "Profile changed. Adapt roadmap while keeping completed work."}
            </span>
          </div>
          <Button
            size="sm"
            variant="terracotta"
            onClick={() => void handleGenerateRoadmap()}
            disabled={loading}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Adapt &amp; Keep Completed Work
          </Button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-800 dark:text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          {notice}
        </div>
      )}

      {actionFeedback && (
        <div
          role="status"
          className="rounded-xl border border-[#246B50]/40 bg-[#246B50]/10 px-4 py-2.5 text-sm text-[#1D5741] dark:text-[#7CD3AF] flex items-center justify-between gap-2"
        >
          <span>{actionFeedback}</span>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {missingPrompt && (
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5 text-[#D77B58]" />}
          title="More Profile Details Needed"
          description={missingPrompt}
          action={
            <Link href="/profile">
              <Button>
                Complete Profile <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />
      )}

      {/* Compact Dark Graphite Progress Bar */}
      {roadmap && (
        <Card tone="graphite">
          <CardContent className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 flex-1 max-w-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="uppercase tracking-wider text-[#C8D98A] font-medium">
                  90-Day Execution Progress
                </span>
                <span className="text-[#F7F6F2] font-semibold tabular-nums">
                  {metrics.roadmapCompletionPercent}% complete
                </span>
              </div>
              <Progress
                value={metrics.roadmapCompletionPercent}
                className="bg-white/10 border-white/10"
                indicatorClassName="bg-[#C8D98A]"
              />
              {roadmap.adaptationNote && (
                <p className="text-xs text-[#B6B9B0]">
                  {roadmap.adaptationNote}
                </p>
              )}
            </div>

            <div className="grid grid-cols-4 gap-3 text-center shrink-0">
              <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                <p className="text-lg font-semibold text-[#C8D98A] tabular-nums">
                  {metrics.completedTasksCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Completed</p>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                <p className="text-lg font-semibold text-[#F7F6F2] tabular-nums">
                  {metrics.pendingTasksCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Pending</p>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                <p className="text-lg font-semibold text-[#D77B58] tabular-nums">
                  {metrics.overdueTasksCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Overdue</p>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 px-3 py-2">
                <p className="text-lg font-semibold text-[#F7F6F2] tabular-nums">
                  {remainingHours}h
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Remaining</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Split Workspace: Timeline (5 cols) + Weekly Workspace (7 cols) */}
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <LoadingCardSkeleton rows={8} />
          </div>
          <div className="lg:col-span-7">
            <LoadingCardSkeleton rows={8} />
          </div>
        </div>
      ) : !roadmap ? (
        <EmptyState
          icon={<Map className="h-5 w-5" />}
          title="No 90-Day Roadmap Generated Yet"
          description="Generate a personalized 3-month, 13-week plan based on your target career, skill gaps, and portfolio projects."
          action={
            <Button onClick={() => void handleGenerateRoadmap()}>
              <Sparkles className="h-4 w-4" />
              Generate 90-Day Roadmap
            </Button>
          }
        />
      ) : (
        <section className="grid gap-6 lg:grid-cols-12 items-start">
          {/* B. Timeline View (Left 5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {roadmap.phases.map((phase) => (
              <Card key={phase.monthNumber}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="font-editorial text-lg">
                      {phase.title}
                    </CardTitle>
                    <Badge variant="outline">
                      {phase.weeks.length} weeks
                    </Badge>
                  </div>
                  <CardDescription className="text-xs">
                    {phase.objective}
                  </CardDescription>
                </CardHeader>

                <CardContent className="pt-1">
                  <div className="relative pl-4 border-l border-[var(--border)] space-y-2.5">
                    {phase.weeks.map((week) => {
                      const total = week.tasks.length;
                      const done = week.tasks.filter((t) => t.completed).length;
                      const isDone = total > 0 && done === total;
                      const isActive = week.weekNumber === activeWeekNumber;
                      const isOverdue =
                        week.weekNumber < activeWeekNumber && !isDone;
                      const isSelected =
                        viewedWeek?.weekNumber === week.weekNumber;

                      return (
                        <button
                          key={week.weekNumber}
                          type="button"
                          onClick={() => setSelectedWeekNum(week.weekNumber)}
                          className={cn(
                            "relative w-full text-left rounded-lg border p-3 transition-colors cursor-pointer",
                            isSelected
                              ? "border-[#246B50] bg-[#246B50]/8"
                              : "border-[var(--border)] bg-[var(--surface)] hover:border-[#246B50]/45"
                          )}
                        >
                          <span
                            className={cn(
                              "absolute -left-[21px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[var(--background)]",
                              isDone
                                ? "bg-[#246B50]"
                                : isOverdue
                                  ? "bg-[#D77B58]"
                                  : isActive
                                    ? "bg-[#C8D98A] ring-2 ring-[#246B50]"
                                    : "bg-[var(--border)]"
                            )}
                          />

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[var(--muted-foreground)]">
                              Week {week.weekNumber}
                              {week.dateRange ? ` · ${week.dateRange}` : ""}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {isDone ? (
                                <Badge variant="success">Done</Badge>
                              ) : isOverdue ? (
                                <Badge variant="terracotta">Overdue</Badge>
                              ) : isActive ? (
                                <Badge variant="lime">Active</Badge>
                              ) : (
                                <Badge variant="outline">Upcoming</Badge>
                              )}
                              <span className="text-[11px] tabular-nums text-[var(--muted-foreground)]">
                                {done}/{total}
                              </span>
                            </div>
                          </div>

                          <p className="text-sm font-medium mt-1 text-[var(--foreground)]">
                            {week.milestoneTitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* Historical Preserved Completed Tasks (if adapted across goals) */}
            {roadmap.preservedCompletedTasks &&
              roadmap.preservedCompletedTasks.length > 0 && (
                <Card tone="stone">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">
                      Preserved Historical Progress (
                      {roadmap.preservedCompletedTasks.length})
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Completed milestones retained from earlier roadmap iterations.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-1.5">
                    {roadmap.preservedCompletedTasks.slice(0, 6).map((t) => (
                      <div
                        key={t.id}
                        className="text-xs flex items-center gap-2 text-[var(--muted-foreground)]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#246B50] shrink-0" />
                        <span>{t.title}</span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
          </div>

          {/* C & D. Weekly Workspace & Daily Tasks (Right 7 cols) */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-20">
            {viewedWeek && (
              <Card>
                <CardHeader className="space-y-3 border-b border-[var(--border)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
                        <span className="inline-flex items-center gap-1 font-medium text-[#246B50]">
                          <Calendar className="h-3.5 w-3.5" />
                          Week {viewedWeek.weekNumber}
                        </span>
                        {viewedWeek.dateRange && (
                          <>
                            <span>·</span>
                            <span>{viewedWeek.dateRange}</span>
                          </>
                        )}
                        {viewedWeek.estimatedHours && (
                          <>
                            <span>·</span>
                            <span>~{viewedWeek.estimatedHours} hrs est.</span>
                          </>
                        )}
                      </div>
                      <CardTitle className="font-editorial text-2xl">
                        {viewedWeek.milestoneTitle}
                      </CardTitle>
                      {viewedWeek.objective && (
                        <CardDescription>{viewedWeek.objective}</CardDescription>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {viewedWeek.weekNumber !== activeWeekNumber && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setActiveRoadmapWeek(viewedWeek.weekNumber)
                          }
                        >
                          Set Active Week
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setAddDialogOpen(true)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Task
                      </Button>
                    </div>
                  </div>

                  {/* Weekly skills + progress */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(viewedWeek.skillsCovered ?? [viewedWeek.focusArea]).map(
                      (skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      )
                    )}
                  </div>

                  {(() => {
                    const wkTotal = viewedWeek.tasks.length;
                    const wkDone = viewedWeek.tasks.filter(
                      (t) => t.completed
                    ).length;
                    const wkPct =
                      wkTotal === 0 ? 0 : Math.round((wkDone / wkTotal) * 100);
                    return (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-xs text-[var(--muted-foreground)]">
                          <span>Weekly Progress</span>
                          <span className="tabular-nums font-medium text-[var(--foreground)]">
                            {wkDone}/{wkTotal} tasks ({wkPct}%)
                          </span>
                        </div>
                        <Progress value={wkPct} />
                      </div>
                    );
                  })()}
                </CardHeader>

                <CardContent className="p-5 space-y-4">
                  {/* Reschedule Overdue Notice if overdue tasks exist */}
                  {metrics.overdueTasksCount > 0 && (
                    <div className="rounded-lg border border-[#D77B58]/40 bg-[#D77B58]/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#A54F30] dark:text-[#F09D7D]">
                        {metrics.overdueTasksCount} unfinished task(s) remain in earlier weeks.
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="terracotta"
                        onClick={handleRescheduleOverdue}
                      >
                        <CalendarClock className="h-3.5 w-3.5" />
                        Reschedule to Week {activeWeekNumber}
                      </Button>
                    </div>
                  )}

                  {/* Daily Tasks List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Daily Learning &amp; Execution Tasks
                    </h3>

                    {viewedWeek.tasks.length === 0 ? (
                      <p className="text-sm text-[var(--muted-foreground)] py-4">
                        All tasks in this week were completed or moved. Add a personal task above if needed.
                      </p>
                    ) : (
                      viewedWeek.tasks.map((task) => (
                        <div
                          key={task.id}
                          className={cn(
                            "rounded-xl border p-4 transition-colors space-y-2.5",
                            task.completed
                              ? "border-[#246B50]/30 bg-[#246B50]/5"
                              : "border-[var(--border)] bg-[var(--surface-subtle)]/45 hover:border-[#246B50]/45"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => toggleRoadmapTask(task.id)}
                              aria-label={
                                task.completed
                                  ? `Undo completion of ${task.title}`
                                  : `Mark ${task.title} complete`
                              }
                              className="mt-0.5 shrink-0 cursor-pointer"
                            >
                              {task.completed ? (
                                <CheckCircle2 className="h-5 w-5 text-[#246B50]" />
                              ) : (
                                <Circle className="h-5 w-5 text-[var(--muted-foreground)] hover:text-[#246B50]" />
                              )}
                            </button>

                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setDetailTask(task)}
                                  className={cn(
                                    "text-left text-sm font-semibold hover:underline cursor-pointer",
                                    task.completed &&
                                      "line-through text-[var(--muted-foreground)]"
                                  )}
                                >
                                  {task.title}
                                </button>

                                <span className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] tabular-nums shrink-0">
                                  <Clock className="h-3 w-3" />
                                  {task.estimatedMinutes} min
                                </span>
                              </div>

                              <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                                {task.description}
                              </p>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                <Badge variant="outline">
                                  {task.category ?? "Practice"}
                                </Badge>
                                <Badge
                                  variant={
                                    task.priority === "high"
                                      ? "terracotta"
                                      : task.priority === "low"
                                        ? "outline"
                                        : "lime"
                                  }
                                >
                                  {task.priority ?? "medium"}
                                </Badge>
                                {task.relatedSkill && (
                                  <Link href="/skills">
                                    <Badge variant="default">
                                      {task.relatedSkill}
                                    </Badge>
                                  </Link>
                                )}
                                {task.relatedProjectId && (
                                  <Link href="/projects">
                                    <Badge variant="success">
                                      <FolderKanban className="h-3 w-3" />
                                      Project Linked
                                    </Badge>
                                  </Link>
                                )}
                                {task.rescheduledFromWeek && (
                                  <Badge variant="terracotta">
                                    Moved from W{task.rescheduledFromWeek}
                                  </Badge>
                                )}
                                {task.isAffectedBySkillChange &&
                                  !task.completed && (
                                    <Badge variant="terracotta">
                                      Skill Updated
                                    </Badge>
                                  )}
                                <Link
                                  href={`/learning?skill=${encodeURIComponent(
                                    task.relatedSkill ?? state.profile.careerGoal
                                  )}&taskId=${encodeURIComponent(task.id)}`}
                                  className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline"
                                >
                                  Study in Hub
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setDetailTask(task)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted-foreground)] hover:text-[#246B50] hover:underline cursor-pointer"
                                >
                                  <Info className="h-3 w-3" />
                                  Details / Edit
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Expected Outcome & Completion Criteria */}
                  {(viewedWeek.expectedOutcome ||
                    viewedWeek.completionCriteria) && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 grid gap-3 sm:grid-cols-2 text-xs">
                      {viewedWeek.expectedOutcome && (
                        <div className="space-y-1">
                          <p className="font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                            Expected Outcome
                          </p>
                          <p className="text-[var(--foreground)] leading-relaxed">
                            {viewedWeek.expectedOutcome}
                          </p>
                        </div>
                      )}
                      {viewedWeek.completionCriteria && (
                        <div className="space-y-1">
                          <p className="font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                            Completion Criteria
                          </p>
                          <p className="text-[var(--foreground)] leading-relaxed">
                            {viewedWeek.completionCriteria}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      )}

      {/* Dialogs */}
      <TaskDetailsDialog
        task={detailTask}
        open={Boolean(detailTask)}
        onOpenChange={(open) => {
          if (!open) setDetailTask(null);
        }}
        onToggleComplete={toggleRoadmapTask}
        onEditTask={editRoadmapTask}
        onDeleteTask={deleteRoadmapTask}
      />

      <AddPersonalTaskDialog
        weekNumber={viewedWeek?.weekNumber ?? activeWeekNumber}
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onAddTask={addPersonalRoadmapTask}
      />

      {roadmap && (
        <WeeklyReviewDialog
          open={reviewOpen}
          onOpenChange={setReviewOpen}
          roadmap={roadmap}
          onRescheduleOverdue={handleRescheduleOverdue}
          onAdjustWorkload={adjustWeeklyHoursBudget}
        />
      )}
        </>
      )}
    </div>
  );
}
