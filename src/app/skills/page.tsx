"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  ExternalLink,
  Loader2,
  Map,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, SkillGapAnalysis, SkillGapItem } from "@/types/career";
import { levelToRating, ratingToLevel } from "@/utils/metrics";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  LoadingCardSkeleton,
  ModeBadge,
} from "@/components/shared/StatusStates";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { SkillCategoryBreakdown } from "@/components/skills/SkillGapCharts";
import { cn } from "@/lib/utils";

const SkillRadarChart = dynamic(
  () =>
    import("@/components/skills/SkillGapCharts").then(
      (mod) => mod.SkillRadarChart
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="h-72 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]"
        aria-label="Loading proficiency radar chart"
      />
    ),
  }
);

const SkillComparisonBarChart = dynamic(
  () =>
    import("@/components/skills/SkillGapCharts").then(
      (mod) => mod.SkillComparisonBarChart
    ),
  {
    ssr: false,
    loading: () => (
      <div
        role="status"
        className="h-72 w-full animate-pulse rounded-lg bg-[var(--surface-subtle)]"
        aria-label="Loading skill comparison chart"
      />
    ),
  }
);

type SkillFilter = "all" | "high" | "technical" | "soft";

export default function SkillGapAnalysisPage() {
  const {
    state,
    aiMode,
    setSkillGap,
    updateSkillProficiency,
    addSkillToProfileAndGap,
    removeSkillFromProfileAndGap,
    addRecommendation,
  } = useCareerOS();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [missingPrompt, setMissingPrompt] = useState<string | null>(null);
  const [filter, setFilter] = useState<SkillFilter>("all");

  // Add skill form state
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillError, setNewSkillError] = useState<string | null>(null);
  const [newSkillCategory, setNewSkillCategory] =
    useState<"technical" | "soft">("technical");
  const [newSkillRating, setNewSkillRating] = useState(2);
  const [pendingDeleteSkill, setPendingDeleteSkill] = useState<string | null>(
    null
  );

  const skillGap = state.skillGap;
  const items = useMemo(() => skillGap?.items ?? [], [skillGap?.items]);

  const filteredItems = useMemo(() => {
    const base = [...items].sort(
      (a, b) =>
        (b.gapScore ??
          Math.max(0, levelToRating(b.requiredLevel) - levelToRating(b.currentLevel))) -
        (a.gapScore ??
          Math.max(0, levelToRating(a.requiredLevel) - levelToRating(a.currentLevel)))
    );

    if (filter === "high") return base.filter((i) => i.priority === "high");
    if (filter === "technical")
      return base.filter((i) => i.category === "technical");
    if (filter === "soft") return base.filter((i) => i.category === "soft");
    return base;
  }, [items, filter]);

  const masteredCount = items.filter((i) => i.status === "mastered").length;
  const developingCount = items.filter((i) => i.status === "developing").length;
  const missingCount = items.filter((i) => i.status === "missing").length;

  async function handleRegenerateAnalysis() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setMissingPrompt(null);

    try {
      const res = await fetch("/api/ai/skill-gap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          roadmap: state.roadmap,
          projects: state.projects,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        analysis?: SkillGapAnalysis | null;
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate skill gap analysis.");
      }

      if (data.insufficientContext) {
        setMissingPrompt(
          data.missingInformationPrompt ||
            "Please add more skills or choose a career goal in your profile."
        );
        return;
      }

      if (!data.analysis) {
        throw new Error("Skill gap endpoint returned an empty analysis.");
      }

      setSkillGap(data.analysis);

      if (data.notice) {
        setNotice(data.notice);
      }

      const topGap = [...data.analysis.items].sort(
        (a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0)
      )[0];

      if (topGap) {
        addRecommendation({
          id: `rec-skillgap-${data.analysis.targetCareer.toLowerCase().replace(/\s+/g, "-")}`,
          title: `Top Skill Gap: ${topGap.skill}`,
          summary:
            topGap.recommendedLearningAction ||
            `Focus on raising ${topGap.skill} from ${topGap.currentRating ?? 1}/5 to ${topGap.requiredRating ?? 4}/5.`,
          actionLabel: "View Skill Breakdown",
          actionRoute: "/skills",
          createdAt: "",
          mode: data.analysis.mode,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete skill gap analysis."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleAddSkill(e: React.FormEvent) {
    e.preventDefault();
    if (!newSkillName.trim()) {
      setNewSkillError("Enter a skill name to add.");
      return;
    }
    setNewSkillError(null);
    addSkillToProfileAndGap(newSkillName, newSkillCategory, newSkillRating);
    setNewSkillName("");
    setNewSkillRating(2);
  }

  function renderPriorityBadge(item: SkillGapItem) {
    if (item.status === "mastered") {
      return <Badge variant="success">Mastered</Badge>;
    }
    if (item.priority === "high") {
      return <Badge variant="terracotta">High Priority</Badge>;
    }
    if (item.priority === "medium") {
      return <Badge variant="lime">Medium Priority</Badge>;
    }
    return <Badge variant="outline">Low Priority</Badge>;
  }

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <BarChart3 className="h-3.5 w-3.5 text-[#246B50]" />
              AI Skill Gap Analysis
            </span>
            <ModeBadge mode={skillGap?.mode ?? aiMode} />
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            Readiness for {state.profile.careerGoal || "Target Role"}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] max-w-2xl">
            Compares {state.profile.name}&apos;s saved skills against real requirements for{" "}
            <strong className="text-[var(--foreground)]">
              {state.profile.careerGoal || "your selected career"}
            </strong>{" "}
            on a 1–5 proficiency scale.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link href="/roadmap">
            <Button variant="outline" size="sm">
              <Map className="h-4 w-4" />
              90-Day Roadmap
            </Button>
          </Link>
          <Button
            onClick={() => void handleRegenerateAnalysis()}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Skills...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Regenerate AI Analysis
              </>
            )}
          </Button>
        </div>
      </header>

      {/* Outdated Analysis Callout */}
      {skillGap?.isOutdated && (
        <div className="rounded-xl border border-[#D77B58]/45 bg-[#D77B58]/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#A54F30] dark:text-[#F09D7D]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {skillGap.outdatedReason ||
                "Your profile or career goal changed since this analysis was generated."}
            </span>
          </div>
          <Button
            size="sm"
            variant="terracotta"
            onClick={() => void handleRegenerateAnalysis()}
            disabled={loading}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Refresh Analysis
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

      {/* Insufficient Context Prompt */}
      {missingPrompt && (
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5 text-[#D77B58]" />}
          title="More Profile Context Needed"
          description={missingPrompt}
          action={
            <Link href="/profile">
              <Button>
                Complete Student Profile <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />
      )}

      {/* Dark Graphite Readiness Summary */}
      <section className="grid gap-4 lg:grid-cols-12">
        <Card tone="graphite" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-[#C8D98A] font-medium">
                Skill Readiness Score
              </span>
              <Badge className="bg-[#C8D98A]/20 text-[#C8D98A] border-[#C8D98A]/30 tabular-nums">
                {items.length} skills evaluated
              </Badge>
            </div>
            <CardTitle className="font-editorial text-4xl text-[#F7F6F2] tabular-nums pt-1">
              {skillGap?.readinessScore ?? 0}%
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress
              value={skillGap?.readinessScore ?? 0}
              className="bg-white/10 border-white/10"
              indicatorClassName="bg-[#C8D98A]"
            />
            <p className="text-xs text-[#B6B9B0] leading-relaxed">
              {skillGap?.summary ||
                "Update your proficiency ratings below or regenerate AI analysis to refresh personalized guidance."}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <p className="text-lg font-semibold text-[#C8D98A] tabular-nums">
                  {masteredCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Mastered</p>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <p className="text-lg font-semibold text-[#F7F6F2] tabular-nums">
                  {developingCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Developing</p>
              </div>
              <div className="rounded-lg bg-white/5 border border-white/10 p-2.5">
                <p className="text-lg font-semibold text-[#D77B58] tabular-nums">
                  {missingCount}
                </p>
                <p className="text-[11px] text-[#B6B9B0]">Missing</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-7">
          <SkillCategoryBreakdown items={items} />
        </div>
      </section>

      {/* Recharts Visualizations */}
      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <LoadingCardSkeleton rows={6} />
          <LoadingCardSkeleton rows={6} />
        </div>
      ) : (
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-xl">
                Proficiency Radar (1–5 Scale)
              </CardTitle>
              <CardDescription>
                Forest green shows your current rating; terracotta marks target career requirements.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SkillRadarChart items={items} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="font-editorial text-xl">
                Current vs. Required Skill Bars
              </CardTitle>
              <CardDescription>
                Side-by-side proficiency gap across top evaluated technical and soft skills.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SkillComparisonBarChart items={items} />
            </CardContent>
          </Card>
        </section>
      )}

      {/* Add Skill Toolbar */}
      <Card tone="stone">
        <CardHeader className="pb-3">
          <CardTitle className="font-editorial text-lg">
            Add a Skill to Your Profile &amp; Gap Tracker
          </CardTitle>
          <CardDescription>
            Adding or updating a skill persists to your Student Profile and recalculates Dashboard readiness immediately.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleAddSkill}
            noValidate
            className="grid gap-3 sm:grid-cols-12 items-start"
          >
            <div className="sm:col-span-5 space-y-1">
              <label
                htmlFor="skills-new-skill-name"
                className="text-xs font-medium text-[var(--muted-foreground)]"
              >
                Skill Name <span className="text-[#A54F30]">*</span>
              </label>
              <Input
                id="skills-new-skill-name"
                value={newSkillName}
                onChange={(e) => {
                  setNewSkillName(e.target.value);
                  setNewSkillError(null);
                }}
                placeholder="e.g., Docker, GraphQL, Public Speaking"
                aria-invalid={Boolean(newSkillError)}
                aria-describedby={
                  newSkillError ? "skills-new-skill-error" : undefined
                }
                className={cn(newSkillError && INVALID_FIELD_CLASS)}
              />
              <FieldError
                id="skills-new-skill-error"
                message={newSkillError}
              />
            </div>

            <div className="sm:col-span-3 space-y-1">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Category
              </label>
              <Select
                value={newSkillCategory}
                onValueChange={(v) =>
                  setNewSkillCategory(v as "technical" | "soft")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="technical">Technical Skill</SelectItem>
                  <SelectItem value="soft">Soft Skill</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs font-medium text-[var(--muted-foreground)]">
                Rating (1–5)
              </label>
              <Select
                value={String(newSkillRating)}
                onValueChange={(v) => setNewSkillRating(Number(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 — Beginner</SelectItem>
                  <SelectItem value="2">2 — Basic</SelectItem>
                  <SelectItem value="3">3 — Intermediate</SelectItem>
                  <SelectItem value="4">4 — Proficient</SelectItem>
                  <SelectItem value="5">5 — Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" />
                Add Skill
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Priority Skill Cards */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold">
              Priority Skill Cards
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Adjust your 1–5 proficiency rating as you learn; completed roadmap tasks remain untouched.
            </p>
          </div>

          <Tabs
            value={filter}
            onValueChange={(val) => setFilter(val as SkillFilter)}
          >
            <TabsList>
              <TabsTrigger value="all">All ({items.length})</TabsTrigger>
              <TabsTrigger value="high">High Priority</TabsTrigger>
              <TabsTrigger value="technical">Technical</TabsTrigger>
              <TabsTrigger value="soft">Soft</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {filteredItems.length === 0 ? (
          <EmptyState
            icon={<BarChart3 className="h-5 w-5" />}
            title="No skills match this filter"
            description="Switch filters above or regenerate AI Skill Gap Analysis to populate career-specific skills."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredItems.map((item) => {
              const currentRating =
                item.currentRating ?? levelToRating(item.currentLevel);
              const requiredRating =
                item.requiredRating ?? levelToRating(item.requiredLevel);
              const gapScore =
                item.gapScore ?? Math.max(0, requiredRating - currentRating);

              return (
                <Card key={item.skill} interactive>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">
                            {item.category === "soft" ? "Soft Skill" : "Technical"}
                          </Badge>
                          {renderPriorityBadge(item)}
                        </div>
                        <CardTitle className="font-editorial text-xl pt-1">
                          {item.skill}
                        </CardTitle>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPendingDeleteSkill(item.skill)}
                        aria-label={`Remove ${item.skill}`}
                        title={`Remove ${item.skill}`}
                        className="p-1.5 rounded-md text-[var(--muted-foreground)] hover:text-[#D77B58] hover:bg-[var(--secondary)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* 1-5 Rating Pills + Slider */}
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          Your Proficiency:{" "}
                          <strong className="text-[#246B50] dark:text-[#7CD3AF] tabular-nums">
                            {currentRating}/5 ({item.currentLevel}%)
                          </strong>
                        </span>
                        <span className="text-[var(--muted-foreground)] tabular-nums">
                          Target: {requiredRating}/5 · Gap: {gapScore}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            onClick={() =>
                              updateSkillProficiency(
                                item.skill,
                                ratingToLevel(rating),
                                item.category
                              )
                            }
                            className={cn(
                              "flex-1 h-7 rounded-md text-xs font-medium border transition-colors cursor-pointer",
                              currentRating === rating
                                ? "bg-[#246B50] text-[#F7F6F2] border-[#246B50]"
                                : "bg-[var(--surface)] text-[var(--muted-foreground)] border-[var(--border)] hover:border-[#246B50]/50"
                            )}
                          >
                            {rating}
                          </button>
                        ))}
                      </div>

                      <Slider
                        value={[item.currentLevel]}
                        min={0}
                        max={100}
                        step={5}
                        onValueChange={([val]) =>
                          updateSkillProficiency(
                            item.skill,
                            val ?? item.currentLevel,
                            item.category
                          )
                        }
                      />
                    </div>

                    {item.reasonForImportance && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                          Why It Matters
                        </p>
                        <p className="text-xs text-[var(--foreground)] leading-relaxed">
                          {item.reasonForImportance}
                        </p>
                      </div>
                    )}

                    {item.recommendedLearningAction && (
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#246B50] dark:text-[#7CD3AF]">
                          Recommended Learning Action
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                          {item.recommendedLearningAction}
                        </p>
                        <Link
                          href={`/learning?skill=${encodeURIComponent(item.skill)}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline pt-0.5"
                        >
                          Learn &amp; Practise in Hub
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}

                    {item.resources.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--muted-foreground)] flex items-center gap-1">
                          <BookOpen className="h-3 w-3" />
                          Learning Resources
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.resources.map((res) => (
                            <a
                              key={res.title}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs hover:border-[#246B50]/50 transition-colors"
                            >
                              <span>{res.title}</span>
                              <span className="text-[var(--muted-foreground)]">
                                ({res.duration})
                              </span>
                              <ExternalLink className="h-3 w-3 text-[var(--muted-foreground)]" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingDeleteSkill)}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteSkill(null);
        }}
        title="Remove tracked skill?"
        description={
          pendingDeleteSkill
            ? `Remove "${pendingDeleteSkill}" from your profile and skill gap analysis?`
            : ""
        }
        confirmLabel="Remove Skill"
        onConfirm={() => {
          if (pendingDeleteSkill) {
            removeSkillFromProfileAndGap(pendingDeleteSkill);
            setPendingDeleteSkill(null);
          }
        }}
      />
    </div>
  );
}
