"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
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

const ReadinessChart = dynamic(
  () =>
    import("@/components/dashboard/ReadinessChart").then(
      (mod) => mod.ReadinessChart
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="h-60 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]"
        aria-label="Loading skill readiness chart"
      />
    ),
  }
);

export default function DashboardPage() {
  const {
    state,
    metrics,
    nextBestAction,
    nextLearningAction,
    isHydrated,
    toggleRoadmapTask,
  } = useCareerOS();

  const nextActions = useMemo(() => {
    const actions: {
      id: string;
      title: string;
      detail: string;
      href: string;
      tag: string;
    }[] = [];

    const biggestGap = [...(state.skillGap?.items ?? [])]
      .sort(
        (a, b) =>
          b.requiredLevel - b.currentLevel - (a.requiredLevel - a.currentLevel)
      )[0];

    if (biggestGap && biggestGap.requiredLevel > biggestGap.currentLevel) {
      actions.push({
        id: "action-gap",
        title: `Raise ${biggestGap.skill} proficiency`,
        detail: `Currently ${biggestGap.currentLevel}% vs ${biggestGap.requiredLevel}% target for ${state.profile.careerGoal}.`,
        href: "/skills",
        tag: "Skill Priority",
      });
    }

    const nextPendingTask = metrics.weeklyTasks.find((t) => !t.completed);
    if (nextPendingTask) {
      actions.push({
        id: "action-task",
        title: nextPendingTask.title,
        detail: `${nextPendingTask.estimatedMinutes} min focus session · ${nextPendingTask.resourceTitle}`,
        href: "/roadmap",
        tag: "This Week",
      });
    }

    const activeProject = state.projects.find(
      (p) => p.saved && p.status === "in_progress"
    );
    if (activeProject) {
      actions.push({
        id: "action-project",
        title: `Advance "${activeProject.title}"`,
        detail: `Move your in-progress portfolio build toward completion.`,
        href: "/projects",
        tag: "Portfolio",
      });
    }

    if (actions.length === 0) {
      actions.push({
        id: "action-discover",
        title: "Run Career Discovery Assessment",
        detail:
          "Update your subjects, skills, and goals to refresh personalized matches.",
        href: "/profile?tab=discovery",
        tag: "Discovery",
      });
    }

    return actions;
  }, [state.skillGap, state.profile.careerGoal, state.projects, metrics.weeklyTasks]);

  const upcomingOpportunities = useMemo(() => {
    const appMap = new Map(
      state.applications.map((a) => [a.opportunityId, a])
    );
    const prioritized = [...state.opportunities].sort((a, b) => {
      const aUser = a.isSampleData ? 1 : 0;
      const bUser = b.isSampleData ? 1 : 0;
      if (aUser !== bUser) return aUser - bUser;
      const aTracked = appMap.has(a.id) ? 0 : 1;
      const bTracked = appMap.has(b.id) ? 0 : 1;
      return aTracked - bTracked;
    });

    return prioritized.slice(0, 3).map((opp) => {
      const app = appMap.get(opp.id);
      return {
        ...opp,
        trackerStatus: app?.status ?? null,
        followUpDate: app?.followUpDate ?? null,
      };
    });
  }, [state.opportunities, state.applications]);

  return (
    <div className="space-y-6">
      {/* Editorial Hero Header */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-2 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
            <span>
              {state.profile.degree} · {state.profile.branch}
            </span>
            <span>·</span>
            <span>{state.profile.academicYear}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--foreground)]">
            Welcome back, {isHydrated ? state.profile.name : "Student"}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] max-w-2xl">
            Your operating briefing for{" "}
            <span className="font-medium text-[var(--foreground)]">
              {state.profile.careerGoal}
            </span>
            . Every metric below updates live as you complete tasks, adjust skills, and ship projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link href="/profile">
            <Button variant="outline" size="sm">
              Edit Profile
            </Button>
          </Link>
          <Link href="/profile?tab=discovery">
            <Button size="sm">
              <Compass className="h-4 w-4" />
              Career Discovery
            </Button>
          </Link>
        </div>
      </section>

      {/* Connected 6-Stage Career Journey Progress Strip */}
      <nav aria-label="CareerOS 6-stage career journey">
        <ol className="grid gap-2 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              stage: "01",
              label: "Discover",
              href: "/profile?tab=discovery",
              done: Boolean(state.profile.careerGoal.trim()),
              stat: state.profile.careerGoal ? "Goal set" : "Set goal",
            },
            {
              stage: "02",
              label: "Analyse",
              href: "/skills",
              done: (state.skillGap?.items.length ?? 0) >= 2,
              stat: state.skillGap
                ? `${state.skillGap.readinessScore}% gap score`
                : "Run gap scan",
            },
            {
              stage: "03",
              label: "Plan",
              href: "/roadmap",
              done: metrics.totalTasksCount > 0,
              stat:
                metrics.totalTasksCount > 0
                  ? `${metrics.completedTasksCount}/${metrics.totalTasksCount} tasks`
                  : "Build 90d plan",
            },
            {
              stage: "04",
              label: "Learn",
              href: "/learning",
              done:
                metrics.learningCompletedCount > 0 ||
                metrics.practiceCompletedCount > 0,
              stat: `${metrics.totalLearningMinutes}m logged`,
            },
            {
              stage: "05",
              label: "Build",
              href: "/projects",
              done: metrics.savedProjectsCount > 0,
              stat: `${metrics.savedProjectsCount} active build(s)`,
            },
            {
              stage: "06",
              label: "Apply",
              href: "/opportunities",
              done: metrics.activeApplicationsCount > 0,
              stat: `${metrics.activeApplicationsCount} tracked`,
            },
          ].map((step) => (
            <li key={step.stage}>
              <Link
                href={step.href}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs transition-colors hover:border-[#246B50]/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] text-[var(--muted-foreground)]">
                      {step.stage}
                    </span>
                    <span className="font-medium text-[var(--foreground)] truncate">
                      {step.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)] truncate">
                    {step.stat}
                  </p>
                </div>
                {step.done ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-[#246B50] shrink-0"
                    aria-label={`${step.label} active`}
                  />
                ) : (
                  <Circle
                    className="h-3.5 w-3.5 text-[var(--muted-foreground)] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {/* Top KPI Row — Functional Asymmetric Grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-labelledby="dashboard-metrics-heading">
        <h2 id="dashboard-metrics-heading" className="sr-only">
          Career Readiness Metrics
        </h2>
        <Card interactive className="sm:col-span-2 xl:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Overall Career Readiness</CardDescription>
              <TrendingUp className="h-4 w-4 text-[#246B50]" />
            </div>
            <CardTitle className="font-editorial text-3xl tabular-nums">
              {metrics.overallReadiness}%
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={metrics.overallReadiness} />
            <p className="text-xs text-[var(--muted-foreground)]">
              Weighted from skill readiness, roadmap progress & saved portfolio builds.
            </p>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Skills Mastered</CardDescription>
              <Target className="h-4 w-4 text-[#246B50]" />
            </div>
            <CardTitle className="font-editorial text-3xl tabular-nums">
              {metrics.skillsMasteredCount}
              <span className="text-base font-sans font-normal text-[var(--muted-foreground)]">
                {" "}
                / {metrics.totalTrackedSkills}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--muted-foreground)]">
              Skills meeting or exceeding the target benchmark for{" "}
              {state.profile.careerGoal}.
            </p>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Roadmap Completion</CardDescription>
              <Badge variant="lime" className="tabular-nums">
                {metrics.completedTasksCount}/{metrics.totalTasksCount} tasks
              </Badge>
            </div>
            <CardTitle className="font-editorial text-3xl tabular-nums">
              {metrics.roadmapCompletionPercent}%
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={metrics.roadmapCompletionPercent} />
            <p className="text-xs text-[var(--muted-foreground)]">
              90-day structured progression across 3 monthly phases.
            </p>
          </CardContent>
        </Card>

        <Card interactive>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardDescription>Current Learning Streak</CardDescription>
              <Flame className="h-4 w-4 text-[#D77B58]" />
            </div>
            <CardTitle className="font-editorial text-3xl tabular-nums">
              {state.streakDays}
              <span className="text-base font-sans font-normal text-[var(--muted-foreground)]">
                {" "}
                days
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--muted-foreground)]">
              {metrics.learningCompletedCount} completed ·{" "}
              {metrics.totalLearningMinutes} min logged ·{" "}
              {metrics.practiceCompletedCount} practice done
            </p>
            <Link
              href={nextLearningAction.route}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline mt-1.5"
            >
              Learning Hub <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </section>

      {/* Main Asymmetric Content Grid (7 cols left / 5 cols right on xl) */}
      <section className="grid gap-6 xl:grid-cols-12">
        {/* Left Column (7 cols): Functional Skill Telemetry + Weekly Tasks */}
        <div className="xl:col-span-7 min-w-0 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="font-editorial text-xl">
                  Skill Readiness vs. Target Benchmark
                </CardTitle>
                <CardDescription>
                  Dark green = mastered · Terracotta = priority gap · Lime bar = target level
                </CardDescription>
              </div>
              <Link href="/skills">
                <Button variant="ghost" size="sm">
                  Details <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <ReadinessChart items={state.skillGap?.items ?? []} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="font-editorial text-xl">
                  This Week&apos;s Focus Tasks
                </CardTitle>
                <CardDescription>
                  Check off tasks directly to recalculate your readiness score and roadmap progress.
                </CardDescription>
              </div>
              <Link href="/roadmap">
                <Button variant="ghost" size="sm">
                  Full Roadmap <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {metrics.weeklyTasks.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)] py-4">
                  No roadmap tasks scheduled yet. Visit the 90-Day Roadmap to generate your plan.
                </p>
              ) : (
                metrics.weeklyTasks.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleRoadmapTask(task.id)}
                    className="w-full text-left rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/55 hover:border-[#246B50]/45 px-3.5 py-3 transition-colors flex items-start gap-3 cursor-pointer"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-5 w-5 text-[#246B50] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-5 w-5 text-[var(--muted-foreground)] shrink-0 mt-0.5" />
                    )}
                    <span className="flex-1 min-w-0 block">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={
                            task.completed
                              ? "text-sm font-medium line-through text-[var(--muted-foreground)]"
                              : "text-sm font-medium text-[var(--foreground)]"
                          }
                        >
                          {task.title}
                        </span>
                        <span className="text-xs text-[var(--muted-foreground)] tabular-nums">
                          {task.estimatedMinutes} min
                        </span>
                      </span>
                      <span className="block text-xs text-[var(--muted-foreground)] mt-0.5">
                        {task.description}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column (5 cols): Selective Dark Graphite AI Insight Panel + Next Actions + Opportunities */}
        <div className="xl:col-span-5 min-w-0 space-y-6">
          {/* Dark Graphite AI Recommendations Panel */}
          <Card tone="graphite">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C8D98A]" />
                  <CardTitle className="font-editorial text-xl text-[#F7F6F2]">
                    Recent AI Recommendations
                  </CardTitle>
                </div>
                <Badge className="bg-[#C8D98A]/20 text-[#C8D98A] border-[#C8D98A]/30">
                  Live Context
                </Badge>
              </div>
              <CardDescription className="text-[#B6B9B0]">
                Guidance anchored to {state.profile.name}&apos;s active goal and saved progress.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Next Best Action Highlight */}
              <div className="rounded-lg border border-[#C8D98A]/35 bg-[#C8D98A]/10 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8D98A]">
                    Next Best Action · {nextBestAction.estimatedTime}
                  </span>
                  <Link
                    href="/agent"
                    className="text-[11px] font-medium text-[#F7F6F2] underline hover:text-[#C8D98A]"
                  >
                    Ask AI Agent
                  </Link>
                </div>
                <h4 className="text-sm font-semibold text-[#F7F6F2]">
                  {nextBestAction.title}
                </h4>
                <p className="text-xs text-[#B6B9B0] leading-relaxed">
                  {nextBestAction.whyItMatters}
                </p>
                <Link
                  href={nextBestAction.route}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D98A] hover:underline pt-0.5"
                >
                  Open {nextBestAction.moduleLabel}
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>

              {state.recentRecommendations.slice(0, 3).map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-lg border border-white/10 bg-white/5 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-medium text-[#F7F6F2]">
                      {rec.title}
                    </h4>
                    {rec.isOutdated && (
                      <Badge variant="terracotta" className="text-[10px] shrink-0">
                        Outdated
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#B6B9B0] leading-relaxed">
                    {rec.summary}
                  </p>
                  <Link
                    href={rec.actionRoute}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#C8D98A] hover:underline pt-1"
                  >
                    {rec.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Recommended Next Actions */}
          <Card tone="stone">
            <CardHeader>
              <CardTitle className="font-editorial text-lg">
                Recommended Next Actions
              </CardTitle>
              <CardDescription>
                Highest-impact moves computed from your current gaps and tasks.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Link
                href={nextLearningAction.route}
                className="block rounded-lg border border-[#246B50]/30 bg-[#246B50]/5 p-3 hover:border-[#246B50]/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[var(--foreground)]">
                    {nextLearningAction.title}
                  </span>
                  <Badge variant="lime">Next Learning · {nextLearningAction.estimatedTime}</Badge>
                </div>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  {nextLearningAction.whyItMatters}
                </p>
              </Link>
              {nextActions.map((act) => (
                <Link
                  key={act.id}
                  href={act.href}
                  className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[#246B50]/45 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--foreground)]">
                      {act.title}
                    </span>
                    <Badge variant="outline">{act.tag}</Badge>
                  </div>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    {act.detail}
                  </p>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Upcoming Opportunities */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle className="font-editorial text-lg">
                  Upcoming Opportunities
                </CardTitle>
                <CardDescription>
                  Curated sample listings — verify deadlines on official sites.
                </CardDescription>
              </div>
              <Link href="/opportunities">
                <Button variant="ghost" size="sm">
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {upcomingOpportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="rounded-lg border border-[var(--border)] p-3 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--foreground)] truncate">
                        {opp.title}
                      </p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {opp.organization} · {opp.location}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {opp.isSampleData ? (
                        <Badge variant="outline">Sample</Badge>
                      ) : (
                        <Badge variant="lime">User-Added</Badge>
                      )}
                      {opp.trackerStatus && (
                        <Badge variant="default">{opp.trackerStatus}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {opp.deadline}
                    {opp.followUpDate
                      ? ` · Follow-up: ${opp.followUpDate}`
                      : ""}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}
