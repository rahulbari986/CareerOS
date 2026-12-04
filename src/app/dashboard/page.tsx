"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Flame,
  Layers,
  Pencil,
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
        className="h-60 w-full animate-pulse rounded-xl bg-[var(--surface-subtle)]"
        aria-label="Loading skill readiness chart"
      />
    ),
  }
);

const TIER_REVEAL = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const },
};

export default function DashboardPage() {
  const {
    state,
    metrics,
    nextBestAction,
    nextLearningAction,
    isHydrated,
    isProfileSet,
    toggleRoadmapTask,
  } = useCareerOS();

  const [recIndex, setRecIndex] = useState(0);

  const recommendationSlides = useMemo(() => {
    const primary = {
      id: "next-best-action",
      badge: `NEXT BEST ACTION · ${nextBestAction.estimatedTime.toUpperCase()}`,
      title: nextBestAction.title,
      summary: nextBestAction.whyItMatters,
      href: nextBestAction.route,
      linkLabel: `Open ${nextBestAction.moduleLabel}`,
      isOutdated: false,
    };

    const extras = state.recentRecommendations.slice(0, 3).map((rec) => ({
      id: rec.id,
      badge: "AI RECOMMENDATION",
      title: rec.title,
      summary: rec.summary,
      href: rec.actionRoute,
      linkLabel: rec.actionLabel,
      isOutdated: Boolean(rec.isOutdated),
    }));

    return [primary, ...extras];
  }, [nextBestAction, state.recentRecommendations]);

  const activeSlideIndex =
    recommendationSlides.length > 0
      ? recIndex % recommendationSlides.length
      : 0;
  const activeSlide = recommendationSlides[activeSlideIndex];

  const nextActions = useMemo(() => {
    const actions: {
      id: string;
      title: string;
      detail: string;
      href: string;
      tag: string;
    }[] = [];

    const biggestGap = [...(state.skillGap?.items ?? [])].sort(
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
        detail: "Move your in-progress portfolio build toward completion.",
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
  }, [
    state.skillGap,
    state.profile.careerGoal,
    state.projects,
    metrics.weeklyTasks,
  ]);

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

  const skillMasteryPercent =
    metrics.totalTrackedSkills > 0
      ? Math.round(
          (metrics.skillsMasteredCount / metrics.totalTrackedSkills) * 100
        )
      : 0;

  const stages = [
    {
      stage: "01",
      label: "Discover",
      href: "/profile?tab=discovery",
      done: Boolean(state.profile.careerGoal.trim()),
    },
    {
      stage: "02",
      label: "Analyse",
      href: "/skills",
      done: (state.skillGap?.items.length ?? 0) >= 2,
    },
    {
      stage: "03",
      label: "Plan",
      href: "/roadmap",
      done: metrics.totalTasksCount > 0,
    },
    {
      stage: "04",
      label: "Learn",
      href: "/learning",
      done:
        metrics.learningCompletedCount > 0 ||
        metrics.practiceCompletedCount > 0,
    },
    {
      stage: "05",
      label: "Build",
      href: "/projects",
      done: metrics.savedProjectsCount > 0,
    },
    {
      stage: "06",
      label: "Apply",
      href: "/opportunities",
      done: metrics.activeApplicationsCount > 0,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-5">
        {/* Tier 1: Executive Briefing Command Header with Sage Botanical Accent */}
        <motion.section
          {...TIER_REVEAL}
          className="surface-card relative overflow-hidden rounded-2xl p-5 sm:p-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 420 110"
            className="pointer-events-none absolute -bottom-2 right-0 h-24 w-80 opacity-60"
            preserveAspectRatio="none"
          >
            <path
              d="M35 110 C 125 65, 225 98, 420 35 L 420 110 Z"
              fill="#E5F0DB"
            />
            <path
              d="M140 110 C 235 76, 315 104, 420 64 L 420 110 Z"
              fill="#CFE3BE"
            />
          </svg>

          <div className="relative z-10 space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(state.profile.degree || state.profile.branch) && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE5D5] bg-[#F5F7F0] px-3 py-1 font-medium text-[#1E3328]">
                  {[state.profile.degree, state.profile.branch]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              {state.profile.academicYear && (
                <span className="inline-flex items-center rounded-full border border-[#DCE5D5] bg-[#F5F7F0] px-3 py-1 text-[#4A5A52]">
                  {state.profile.academicYear}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6DFC0] bg-[#E8F3DF] px-3 py-1 font-medium text-[#144330]">
                <Target className="h-3.5 w-3.5 text-[#1E6B4A]" aria-hidden="true" />
                Target: {state.profile.careerGoal || "Not set yet"}
              </span>
            </div>

            <h1 className="font-editorial text-2xl sm:text-[32px] font-semibold tracking-tight text-[#12291E] leading-tight">
              Welcome back
              {isHydrated && state.profile.name ? `, ${state.profile.name}` : ""}{" "}
              <span aria-hidden="true">👋</span>
            </h1>

            <p className="text-sm text-[var(--muted-foreground)] max-w-2xl leading-relaxed">
              {isProfileSet && state.profile.careerGoal ? (
                <>
                  Career briefing for{" "}
                  <span className="font-medium text-[#12291E]">
                    {state.profile.careerGoal}
                  </span>
                  . Updates automatically as you track tasks and skills.
                </>
              ) : (
                "Please fill your details first to unlock your skill benchmarks, 90-day roadmap, and career guidance."
              )}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
            <Button variant="outline" size="default" pill asChild>
              <Link href="/profile">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Profile
              </Link>
            </Button>
            <Button
              variant="primary"
              size="default"
              pill
              effect="compass"
              asChild
            >
              <Link href="/profile?tab=discovery">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Career Discovery
              </Link>
            </Button>
          </div>
        </motion.section>

        {/* Tier 2: Connected Horizontal 6-Stage Stepper Bar */}
        <nav
          aria-label="CareerOS 6-stage career journey"
          className="surface-card rounded-2xl px-4 py-3.5"
        >
          <ol className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:items-center lg:justify-between gap-3 lg:gap-0">
            {stages.map((step, index) => (
              <React.Fragment key={step.stage}>
                <li className="shrink-0">
                  <Link
                    href={step.href}
                    className="group inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm transition-colors hover:bg-[#EFF5E9]"
                  >
                    {step.done ? (
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-[#144330] text-[#FAF9F3] shadow-xs transition-transform duration-200 group-hover:scale-105"
                        aria-label={`${step.label} active`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                      </span>
                    ) : (
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#B9C5BA] bg-white transition-colors group-hover:border-[#144330]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-mono text-[11px] font-medium text-[var(--muted-foreground)]">
                      {step.stage}
                    </span>
                    <span className="font-semibold text-[#12291E] group-hover:text-[#144330]">
                      {step.label}
                    </span>
                  </Link>
                </li>
                {index < stages.length - 1 && (
                  <li
                    aria-hidden="true"
                    className={`hidden lg:block h-[2px] flex-1 mx-2 rounded-full ${
                      step.done ? "bg-[#144330]/30" : "bg-[#DCE5D5]"
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </ol>
        </nav>

        {/* Tier 3: Structured 4-Column Equal-Height KPI Strip */}
        <section
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 items-stretch"
          aria-labelledby="dashboard-metrics-heading"
        >
          <h2 id="dashboard-metrics-heading" className="sr-only">
            Career Readiness Metrics
          </h2>

          <Card interactive className="flex flex-col justify-between rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F3DF] text-[#144330]">
                  <Target className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <CardDescription className="text-[13px] font-medium text-[#1E3328]">
                  Overall Career Readiness
                </CardDescription>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <CardTitle className="font-editorial text-3xl font-bold tabular-nums text-[#12291E]">
                  {metrics.overallReadiness}%
                </CardTitle>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F2DA] px-2.5 py-0.5 text-[11px] font-semibold text-[#195E40] tabular-nums">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  Active
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-1">
              <Progress
                value={metrics.overallReadiness}
                aria-label="Overall Career Readiness percentage"
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                Combined skills, roadmap &amp; project score.
              </p>
            </CardContent>
          </Card>

          <Card interactive className="flex flex-col justify-between rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F3DF] text-[#144330]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <CardDescription className="text-[13px] font-medium text-[#1E3328]">
                  Skills Mastered
                </CardDescription>
              </div>
              <CardTitle className="font-editorial text-3xl font-bold tabular-nums text-[#12291E] pt-2">
                {metrics.skillsMasteredCount}
                <span className="text-lg font-sans font-normal text-[var(--muted-foreground)]">
                  {" "}
                  / {metrics.totalTrackedSkills}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-1">
              <Progress
                value={skillMasteryPercent}
                aria-label="Mastered skills percentage"
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                Benchmarked for {state.profile.careerGoal}.
              </p>
            </CardContent>
          </Card>

          <Card interactive className="flex flex-col justify-between rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F3DF] text-[#144330]">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <CardDescription className="text-[13px] font-medium text-[#1E3328]">
                  Roadmap Completion
                </CardDescription>
              </div>
              <div className="flex items-center justify-between gap-2 pt-2">
                <CardTitle className="font-editorial text-3xl font-bold tabular-nums text-[#12291E]">
                  {metrics.roadmapCompletionPercent}%
                </CardTitle>
                <Badge variant="lime" className="rounded-full tabular-nums">
                  {metrics.completedTasksCount}/{metrics.totalTasksCount} tasks
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-1">
              <Progress
                value={metrics.roadmapCompletionPercent}
                aria-label="Roadmap completion percentage"
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                Across 3 monthly phases.
              </p>
            </CardContent>
          </Card>

          <Card interactive className="flex flex-col justify-between rounded-2xl">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEF2E2] text-[#D97706]">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <CardDescription className="text-[13px] font-medium text-[#1E3328]">
                  Current Learning Streak
                </CardDescription>
              </div>
              <CardTitle className="font-editorial text-3xl font-bold tabular-nums text-[#12291E] pt-2">
                {state.streakDays}
                <span className="text-base font-sans font-normal text-[var(--muted-foreground)]">
                  {" "}
                  days
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-1">
              <p className="text-xs text-[var(--muted-foreground)]">
                {metrics.learningCompletedCount} completed ·{" "}
                {metrics.totalLearningMinutes} min logged ·{" "}
                {metrics.practiceCompletedCount} practice
              </p>
              <Link
                href={nextLearningAction.route}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#144330] hover:underline"
              >
                Open Learning Hub <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </section>

        {/* Tier 4: Balanced Benchmark Chart + Deep Forest AI Recommendations Carousel */}
        <section className="grid gap-5 xl:grid-cols-12 items-start">
          {/* Left Column (7 cols): Skill Telemetry + Focus Tasks */}
          <div className="xl:col-span-7 min-w-0 space-y-5">
            <Card className="rounded-2xl">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-[var(--border)]/60 pb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F3DF] text-[#144330]">
                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <CardTitle className="font-editorial text-xl text-[#12291E]">
                      Skill Readiness vs. Target Benchmark
                    </CardTitle>
                  </div>
                  <CardDescription className="flex flex-wrap items-center gap-4 text-xs pt-0.5 pl-9">
                    <span className="inline-flex items-center gap-1.5 text-[#1E3328]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#144330]" />
                      Mastered
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#1E3328]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#E89238]" />
                      Priority Gap
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[#1E3328]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#DCE8C8]" />
                      Target Benchmark
                    </span>
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  pill
                  effect="arrow"
                  asChild
                  className="shrink-0"
                >
                  <Link href="/skills">
                    Skill Analysis <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="pt-4">
                <ReadinessChart items={state.skillGap?.items ?? []} />
              </CardContent>
            </Card>

            <Card className="rounded-2xl">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-[var(--border)]/60 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="font-editorial text-xl text-[#12291E]">
                      This Week&apos;s Focus Tasks
                    </CardTitle>
                    <Badge variant="outline" className="rounded-full font-mono text-[10px]">
                      Week {metrics.currentWeekNumber}
                    </Badge>
                  </div>
                  <CardDescription>
                    Click any task to update readiness and streak.
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  pill
                  effect="arrow"
                  asChild
                  className="shrink-0"
                >
                  <Link href="/roadmap">
                    Full Roadmap <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-4">
                {metrics.weeklyTasks.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)] py-4">
                    No roadmap tasks scheduled yet. Visit the 90-Day Roadmap to
                    generate your plan.
                  </p>
                ) : (
                  metrics.weeklyTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => toggleRoadmapTask(task.id)}
                      className="w-full text-left rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/45 hover:border-[#144330]/45 hover:bg-white px-3.5 py-3 transition-all flex items-start gap-3 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckCircle2 className="h-5 w-5 text-[#144330] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="h-5 w-5 text-[var(--muted-foreground)] shrink-0 mt-0.5" />
                      )}
                      <span className="flex-1 min-w-0 block">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={
                              task.completed
                                ? "text-sm font-medium line-through text-[var(--muted-foreground)]"
                                : "text-sm font-medium text-[#12291E]"
                            }
                          >
                            {task.title}
                          </span>
                          <span className="rounded-full border border-[var(--border)] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[var(--muted-foreground)] tabular-nums">
                            {task.estimatedMinutes} min
                          </span>
                        </span>
                        <span className="block text-xs text-[var(--muted-foreground)] mt-1">
                          {task.description}
                        </span>
                      </span>
                    </button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column (5 cols): Deep Forest AI Recommendations Card + Next Actions */}
          <div className="xl:col-span-5 min-w-0 space-y-5">
            <Card tone="graphite" className="rounded-2xl overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Sparkles
                      className="h-4 w-4 text-[#C8D98A] mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <CardTitle className="font-editorial text-xl text-[#FAF9F3] leading-snug">
                      Recent AI Recommendations
                    </CardTitle>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-2.5 py-1 text-[11px] font-medium text-[#EAF4E1]">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#8CE0A7]"
                      aria-hidden="true"
                    />
                    Personalized
                  </span>
                </div>
                <CardDescription className="text-[#C8D7CE] text-xs pt-1">
                  {state.profile.name
                    ? `Based on ${state.profile.name}'s profile and progress.`
                    : "Complete your profile to personalize AI insights."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pt-1">
                {!isProfileSet ? (
                  <div className="rounded-2xl border border-white/18 bg-white/[0.08] p-4 sm:p-5 space-y-2.5">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D2E7B8]">
                      PROFILE REQUIRED
                    </span>
                    <h3 className="text-sm sm:text-base font-semibold text-[#FAF9F3] leading-snug">
                      Please fill your details first
                    </h3>
                    <p className="text-xs text-[#D5E1D9] leading-relaxed">
                      Add your degree, skills, and target career goal so the AI
                      coach can generate relevant actions.
                    </p>
                    <Link
                      href="/profile"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#D6E79B] hover:underline pt-1"
                    >
                      Go to Profile Setup
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                ) : activeSlide ? (
                  <div className="rounded-2xl border border-white/18 bg-white/[0.08] p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D2E7B8]">
                        {activeSlide.badge}
                      </span>
                      <Button
                        size="sm"
                        pill
                        effect="sparkle"
                        asChild
                        className="h-7 px-3 text-[11px] bg-white/14 text-[#FAF9F3] border border-white/25 hover:bg-white/22 shadow-xs"
                      >
                        <Link href="/agent">
                          <Sparkles className="h-3 w-3 text-[#C8D98A]" aria-hidden="true" />
                          Ask AI Agent
                        </Link>
                      </Button>
                    </div>

                    <h3 className="text-sm sm:text-base font-semibold text-[#FAF9F3] leading-snug">
                      {activeSlide.title}
                    </h3>

                    <p className="text-xs text-[#D5E1D9] leading-relaxed">
                      {activeSlide.summary}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <Link
                        href={activeSlide.href}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#D6E79B] hover:underline"
                      >
                        {activeSlide.linkLabel}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      {activeSlide.isOutdated && (
                        <Badge variant="terracotta" className="text-[10px]">
                          Outdated
                        </Badge>
                      )}
                    </div>
                  </div>
                ) : null}

                {isProfileSet && recommendationSlides.length > 1 && (
                  <div className="flex items-center justify-between pt-1">
                    <div
                      className="flex items-center gap-1.5"
                      role="tablist"
                      aria-label="Recommendation slides"
                    >
                      {recommendationSlides.map((slide, idx) => {
                        const isActive = idx === activeSlideIndex;
                        return (
                          <button
                            key={slide.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`View recommendation ${idx + 1}: ${slide.title}`}
                            onClick={() => setRecIndex(idx)}
                            className={`h-2 rounded-full transition-all cursor-pointer ${
                              isActive
                                ? "w-5 bg-[#FAF9F3]"
                                : "w-2 bg-white/35 hover:bg-white/60"
                            }`}
                          />
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setRecIndex(
                            (prev) =>
                              (prev - 1 + recommendationSlides.length) %
                              recommendationSlides.length
                          )
                        }
                        aria-label="Previous recommendation"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/12 text-[#FAF9F3] transition-all hover:bg-white/22 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRecIndex(
                            (prev) => (prev + 1) % recommendationSlides.length
                          )
                        }
                        aria-label="Next recommendation"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/12 text-[#FAF9F3] transition-all hover:bg-white/22 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card tone="stone" className="rounded-2xl">
              <CardHeader className="border-b border-[var(--border)]/70 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-editorial text-lg text-[#12291E]">
                    Recommended Next Actions
                  </CardTitle>
                  <Layers
                    className="h-4 w-4 text-[var(--muted-foreground)]"
                    aria-hidden="true"
                  />
                </div>
                <CardDescription>
                  Top actions from open gaps and tasks.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-4">
                {!isProfileSet ? (
                  <div className="rounded-xl border border-dashed border-[var(--border)] bg-white/75 p-4 text-center space-y-2">
                    <p className="text-xs font-medium text-[#12291E]">
                      Please fill your details first
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Next actions appear after saving your profile and skills.
                    </p>
                  </div>
                ) : (
                  <>
                    <Link
                      href={nextLearningAction.route}
                      className="block rounded-xl border border-[#144330]/25 bg-[#E8F3DF]/55 p-3.5 hover:border-[#144330]/55 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#12291E]">
                          {nextLearningAction.title}
                        </span>
                        <Badge variant="lime" className="rounded-full">
                          Next Learning · {nextLearningAction.estimatedTime}
                        </Badge>
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] mt-1">
                        {nextLearningAction.whyItMatters}
                      </p>
                    </Link>
                    {nextActions.map((act) => (
                      <Link
                        key={act.id}
                        href={act.href}
                        className="block rounded-xl border border-[var(--border)] bg-white p-3.5 hover:border-[#144330]/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-[#12291E]">
                            {act.title}
                          </span>
                          <Badge variant="outline" className="rounded-full">
                            {act.tag}
                          </Badge>
                        </div>
                        <p className="text-xs text-[var(--muted-foreground)] mt-1">
                          {act.detail}
                        </p>
                      </Link>
                    ))}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Tier 5: Full-Width Balanced Upcoming Opportunities Strip */}
        <Card className="rounded-2xl">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)]/60 pb-4">
            <div className="space-y-0.5">
              <CardTitle className="font-editorial text-xl text-[#12291E]">
                Upcoming Opportunities &amp; Application Pipeline
              </CardTitle>
              <CardDescription>
                Curated &amp; tracked roles — verify deadlines on official sites.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              pill
              effect="arrow"
              asChild
              className="shrink-0"
            >
              <Link href="/opportunities">
                View All Opportunities <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-4">
            {upcomingOpportunities.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/35 p-6 text-center space-y-2">
                <p className="text-sm font-medium text-[#12291E]">
                  No opportunities added yet
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {isProfileSet
                    ? "Add roles, hackathons, or internships in Opportunities to track deadlines."
                    : "Please fill your details first, then add opportunities to track here."}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {upcomingOpportunities.map((opp) => (
                  <Link
                    key={opp.id}
                    href="/opportunities"
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-4 transition-all hover:border-[#144330]/45 hover:bg-white"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {opp.isSampleData ? (
                          <Badge variant="outline" className="rounded-full">
                            Curated
                          </Badge>
                        ) : (
                          <Badge variant="lime" className="rounded-full">
                            Custom
                          </Badge>
                        )}
                        {opp.trackerStatus && (
                          <Badge variant="default" className="rounded-full">
                            {opp.trackerStatus}
                          </Badge>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#12291E] line-clamp-1">
                          {opp.title}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                          {opp.organization} · {opp.location}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 border-t border-[var(--border)]/60 pt-2.5 text-[11px] text-[var(--muted-foreground)] font-mono">
                      <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>
                        {opp.deadline}
                        {opp.followUpDate
                          ? ` · Follow-up: ${opp.followUpDate}`
                          : ""}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MotionConfig>
  );
}
