"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, WeeklyActionPlan } from "@/types/career";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  EmptyState,
  LoadingCardSkeleton,
  ModeBadge,
} from "@/components/shared/StatusStates";

export function WeeklyPlanTab() {
  const {
    state,
    metrics,
    setWeeklyActionPlan,
    markWeeklyActionAddedToRoadmap,
  } = useCareerOS();

  const [hours, setHours] = useState(
    state.roadmap?.weeklyHoursBudget ?? 9
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [missingPrompt, setMissingPrompt] = useState<string | null>(null);

  const plan = state.weeklyActionPlan;

  async function handleGeneratePlan() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setMissingPrompt(null);

    try {
      const res = await fetch("/api/ai/weekly-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          opportunities: state.opportunities,
          applications: state.applications,
          learningResources: state.learningResources,
          practiceActivities: state.practiceActivities,
          weeklyHoursBudget: hours,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        plan?: WeeklyActionPlan | null;
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate weekly plan.");
      }

      if (data.insufficientContext) {
        setMissingPrompt(
          data.missingInformationPrompt ||
            "Complete your profile skills and career goal first."
        );
        return;
      }

      if (!data.plan) {
        throw new Error("Weekly plan endpoint returned empty plan.");
      }

      setWeeklyActionPlan(data.plan);
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to generate weekly plan."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card tone="graphite">
        <CardContent className="p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5 max-w-xl">
            <span className="text-xs font-medium uppercase tracking-wider text-[#C8D98A]">
              Weekly Career Action Plan
            </span>
            <h2 className="font-editorial text-2xl text-[#F7F6F2]">
              3–5 Focused Priorities for Week {metrics.currentWeekNumber}
            </h2>
            <p className="text-xs text-[#B6B9B0]">
              Synthesized from your skill gaps, pending/overdue roadmap tasks, active projects, and upcoming deadlines. Review each action before adding it to your roadmap.
            </p>
          </div>

          <div className="space-y-3 min-w-[230px]">
            <div className="flex items-center justify-between text-xs text-[#F7F6F2]">
              <span>Weekly Study Budget</span>
              <span className="font-semibold text-[#C8D98A] tabular-nums">
                {hours} hrs/week
              </span>
            </div>
            <Slider
              value={[hours]}
              min={4}
              max={25}
              step={1}
              onValueChange={([v]) => setHours(v ?? hours)}
            />
            <Button
              onClick={() => void handleGeneratePlan()}
              disabled={loading}
              className="w-full bg-[#C8D98A] text-[#252923] hover:bg-[#B8CB75]"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Weekly Plan...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Weekly Plan
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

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
      {missingPrompt && (
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5 text-[#D77B58]" />}
          title="More Profile Context Needed"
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

      {loading ? (
        <LoadingCardSkeleton rows={6} />
      ) : !plan ? (
        <EmptyState
          icon={<CalendarPlus className="h-5 w-5" />}
          title="No Weekly Action Plan Generated Yet"
          description="Set your weekly study hours above and click Generate Weekly Plan to receive 3–5 personalized actions."
        />
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-editorial text-xl">
                {plan.weeklyObjective}
              </CardTitle>
              <ModeBadge mode={plan.mode} />
            </div>
            <CardDescription>
              Approve individual actions below to add them into Week {metrics.currentWeekNumber} of your 90-Day Roadmap without overwriting completed tasks.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3">
            {plan.actions.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/50 p-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                      variant={
                        act.priority === "high"
                          ? "terracotta"
                          : act.priority === "low"
                            ? "outline"
                            : "lime"
                      }
                    >
                      {act.priority} priority
                    </Badge>
                    <Badge variant="outline">{act.relatedSkillOrProject}</Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] tabular-nums">
                      <Clock className="h-3 w-3" />
                      {act.estimatedMinutes} min
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold">{act.title}</h4>
                  <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                    {act.description}
                  </p>
                  <p className="text-xs text-[#246B50] dark:text-[#7CD3AF]">
                    Outcome: {act.expectedOutcome}
                  </p>
                </div>

                <div className="shrink-0">
                  {act.addedToRoadmap ? (
                    <Button type="button" size="sm" variant="secondary" disabled>
                      <CheckCircle2 className="h-4 w-4 text-[#246B50]" />
                      Added to Week {metrics.currentWeekNumber}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        markWeeklyActionAddedToRoadmap(
                          act.id,
                          metrics.currentWeekNumber
                        )
                      }
                    >
                      <CalendarPlus className="h-4 w-4" />
                      Approve &amp; Add to Roadmap
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
