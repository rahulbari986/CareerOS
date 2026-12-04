"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  Sparkles,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, CareerRecommendation } from "@/types/career";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingCardSkeleton } from "@/components/shared/StatusStates";

export function CareerDiscoveryPanel() {
  const {
    state,
    setAssessment,
    selectCareerGoal,
    addRecommendation,
  } = useCareerOS();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<string | null>(null);

  const hasRequiredInputs =
    state.profile.interests.length > 0 &&
    (state.profile.technicalSkills.length > 0 ||
      state.profile.softSkills.length > 0);

  async function runAssessment() {
    if (!hasRequiredInputs) {
      setError(
        "Please add at least one interest and one skill in your Profile first before running AI Career Discovery."
      );
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/ai/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: state.profile }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        recommendations?: CareerRecommendation[];
        notice?: string;
        error?: string;
      };

      if (!res.ok || !data.recommendations) {
        throw new Error(data.error || "Failed to run career assessment.");
      }

      const mode: AIMode = data.mode === "live" ? "live" : "demo";

      setAssessment({
        completedAt: new Date().toISOString(),
        recommendations: data.recommendations,
        selectedCareerId:
          data.recommendations.find(
            (r) => r.title.toLowerCase() === state.profile.careerGoal.toLowerCase()
          )?.id ?? data.recommendations[0]?.id ?? null,
        mode,
      });

      if (data.notice) {
        setNotice(data.notice);
      }

      const top = data.recommendations[0];
      if (top) {
        addRecommendation({
          id: `rec-assess-${top.id}`,
          title: `Top Career Fit: ${top.title} (${top.matchScore}% match)`,
          summary: top.explanation,
          actionLabel: "Inspect Career Match",
          actionRoute: "/profile?tab=discovery",
          createdAt: "",
          mode,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete assessment right now."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSelectCareer(rec: CareerRecommendation) {
    selectCareerGoal(rec.title, rec.id);
    addRecommendation({
      id: `rec-select-${rec.id}`,
      title: `Selected Target: ${rec.title}`,
      summary: `Focus on ${rec.requiredSkills.slice(0, 3).join(", ")} (${rec.estimatedTimeline}).`,
      actionLabel: "Review Skill Gaps",
      actionRoute: "/skills",
      createdAt: "",
      mode: state.assessment?.mode ?? "demo",
    });
    setSelectedNotice(
      `Target career updated to "${rec.title}". Your Dashboard and next steps now reflect this goal.`
    );
  }

  const recommendations = state.assessment?.recommendations ?? [];

  return (
    <div className="space-y-6">
      {/* Dark Graphite Context Summary + Trigger */}
      <Card tone="graphite">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#C8D98A]" />
              <span className="text-xs uppercase tracking-wider text-[#C8D98A] font-medium">
                AI Career Assessment
              </span>
            </div>
            <CardTitle className="font-editorial text-2xl text-[#F7F6F2]">
              Discover 3 Tailored Career Paths
            </CardTitle>
            <CardDescription className="text-[#B6B9B0] max-w-2xl">
              Scores {state.profile.technicalSkills.length} technical skills,{" "}
              {state.profile.softSkills.length} soft skills, subjects, and interests.
            </CardDescription>
          </div>
          <Button
            variant="ai"
            pill
            loading={loading}
            disabled={!hasRequiredInputs}
            onClick={() => void runAssessment()}
            className="shrink-0"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Run AI Assessment
          </Button>
        </CardHeader>
      </Card>

      {error && (
        <div className="rounded-lg border border-[#D77B58]/50 bg-[#D77B58]/10 px-4 py-3 text-sm text-[#A54F30] dark:text-[#F09D7D]">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          {notice}
        </div>
      )}

      {selectedNotice && (
        <div className="rounded-lg border border-[#246B50]/40 bg-[#246B50]/10 px-4 py-3 text-sm text-[#1D5741] dark:text-[#7CD3AF] flex flex-wrap items-center justify-between gap-3">
          <span>{selectedNotice}</span>
          <div className="flex items-center gap-2">
            <Link href="/skills">
              <Button size="sm" variant="outline">
                View Skill Gaps
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">Dashboard</Button>
            </Link>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <LoadingCardSkeleton rows={5} />
          <LoadingCardSkeleton rows={5} />
          <LoadingCardSkeleton rows={5} />
        </div>
      ) : (
        <div className="space-y-3">
          {state.assessment && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
              <span>
                Showing {recommendations.length} recommended career paths for{" "}
                <strong className="text-[var(--foreground)]">
                  {state.profile.name}
                </strong>
              </span>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-3">
            {recommendations.map((rec) => {
              const isSelected =
                state.profile.careerGoal.toLowerCase() ===
                rec.title.toLowerCase();

              return (
                <Card
                  key={rec.id}
                  interactive
                  className={
                    isSelected
                      ? "border-[#246B50] ring-1 ring-[#246B50]/30 flex flex-col justify-between"
                      : "flex flex-col justify-between"
                  }
                >
                  <div>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={isSelected ? "success" : "lime"}>
                          {rec.matchScore}% Match
                        </Badge>
                        {isSelected && (
                          <Badge variant="default">
                            <Check className="h-3 w-3" />
                            Active Goal
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="font-editorial text-xl pt-2">
                        {rec.title}
                      </CardTitle>
                      <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{rec.estimatedTimeline}</span>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                      <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                        {rec.explanation}
                      </p>

                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                          Core Skills Required
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {rec.requiredSkills.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                          Learning Trajectory
                        </p>
                        <ul className="space-y-1 text-xs text-[var(--muted-foreground)]">
                          {rec.learningPathSummary.map((stepText, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="text-[#246B50] font-semibold">
                                {idx + 1}.
                              </span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </div>

                  <div className="p-5 pt-2">
                    <Button
                      className="w-full"
                      variant={isSelected ? "secondary" : "default"}
                      onClick={() => handleSelectCareer(rec)}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4 w-4 text-[#246B50]" />
                          Selected Target Career
                        </>
                      ) : (
                        <>
                          Choose This Career Path
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
