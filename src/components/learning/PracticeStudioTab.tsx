"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type {
  AIMode,
  PracticeActivityItem,
  PracticeActivityType,
  PracticeEvaluation,
  ProjectDifficulty,
} from "@/types/career";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  ModeBadge,
} from "@/components/shared/StatusStates";

interface PracticeStudioTabProps {
  initialSkill?: string;
  initialProjectId?: string;
  initialTaskId?: string;
}

const ACTIVITY_TYPE_LABELS: Record<PracticeActivityType, string> = {
  topic_exercise: "Topic Exercise",
  coding_challenge: "Coding Challenge",
  concept_question: "Concept Question",
  short_assessment: "Short Assessment",
  project_task: "Project Practice Task",
};

function createPracticeItem(
  base: Omit<PracticeActivityItem, "id" | "createdAt" | "completed">
): PracticeActivityItem {
  return {
    ...base,
    id: `prac-${Date.now()}`,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

export function PracticeStudioTab({
  initialSkill,
  initialProjectId,
  initialTaskId,
}: PracticeStudioTabProps) {
  const {
    state,
    aiMode,
    addPracticeActivity,
    submitPracticeEvaluation,
    confirmPracticeProficiency,
  } = useCareerOS();

  const skillOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of state.profile.technicalSkills) {
      map.set(s.name, s.proficiency);
    }
    for (const s of state.profile.softSkills) {
      if (!map.has(s.name)) map.set(s.name, s.proficiency);
    }
    for (const g of state.skillGap?.items ?? []) {
      if (!map.has(g.skill)) map.set(g.skill, g.currentLevel);
    }
    return Array.from(map.entries()).map(([name, proficiency]) => ({
      name,
      proficiency,
    }));
  }, [state.profile, state.skillGap]);

  const defaultSkillName = useMemo(() => {
    if (
      initialSkill &&
      skillOptions.some(
        (s) => s.name.toLowerCase() === initialSkill.toLowerCase()
      )
    ) {
      return (
        skillOptions.find(
          (s) => s.name.toLowerCase() === initialSkill.toLowerCase()
        )?.name ?? skillOptions[0]?.name ?? ""
      );
    }
    const topGap = [...(state.skillGap?.items ?? [])]
      .filter((i) => i.status !== "mastered")
      .sort((a, b) => (b.gapScore ?? 0) - (a.gapScore ?? 0))[0];
    return topGap?.skill ?? skillOptions[0]?.name ?? "";
  }, [initialSkill, skillOptions, state.skillGap]);

  const [selectedSkill, setSelectedSkill] = useState(defaultSkillName);
  const [activityType, setActivityType] =
    useState<PracticeActivityType>("coding_challenge");
  const [difficulty, setDifficulty] =
    useState<ProjectDifficulty>("intermediate");
  const [projectId, setProjectId] = useState(initialProjectId || "none");

  const activeSkillEntry =
    skillOptions.find((s) => s.name === selectedSkill) ?? skillOptions[0];
  const currentProficiency = activeSkillEntry?.proficiency ?? 50;

  const activities = useMemo(
    () => state.practiceActivities ?? [],
    [state.practiceActivities]
  );
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(
    activities[0]?.id ?? null
  );

  const activeActivity = useMemo(
    () =>
      activities.find((a) => a.id === selectedActivityId) ??
      activities[0] ??
      null,
    [activities, selectedActivityId]
  );

  const [answerDraft, setAnswerDraft] = useState(
    activeActivity?.studentAnswer ?? ""
  );
  const [minutesSpent, setMinutesSpent] = useState("20");
  const [showHints, setShowHints] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const savedProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  function selectActivity(act: PracticeActivityItem) {
    setSelectedActivityId(act.id);
    setAnswerDraft(act.studentAnswer ?? "");
    setMinutesSpent(String(act.durationMinutes || 20));
    setShowHints(false);
    setError(null);
  }

  async function handleGenerateActivity() {
    if (!selectedSkill.trim()) {
      setError("Select or add a skill in Profile before generating practice.");
      return;
    }
    setGenerating(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/ai/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          profile: state.profile,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          learningResources: state.learningResources,
          practiceActivities: state.practiceActivities,
          skill: selectedSkill,
          proficiency: currentProficiency,
          activityType,
          difficulty,
          relatedProjectId: projectId === "none" ? undefined : projectId,
          relatedRoadmapTaskId: initialTaskId || undefined,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        activity?: {
          title: string;
          prompt: string;
          hints: string[];
          durationMinutes: number;
        };
        notice?: string;
        error?: string;
      };

      if (!res.ok || !data.activity) {
        throw new Error(data.error || "Failed to generate practice activity.");
      }

      const item = createPracticeItem({
        title: data.activity.title,
        skill: selectedSkill,
        activityType,
        difficulty,
        prompt: data.activity.prompt,
        hints: data.activity.hints,
        relatedProjectId: projectId === "none" ? undefined : projectId,
        relatedRoadmapTaskId: initialTaskId || undefined,
        durationMinutes: data.activity.durationMinutes,
        mode: data.mode === "live" ? "live" : "demo",
      });

      addPracticeActivity(item);
      setSelectedActivityId(item.id);
      setAnswerDraft("");
      setMinutesSpent(String(item.durationMinutes));
      setShowHints(false);
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate activity."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleEvaluateAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeActivity || !answerDraft.trim()) return;

    setEvaluating(true);
    setError(null);
    setNotice(null);

    const skillProf =
      skillOptions.find(
        (s) => s.name.toLowerCase() === activeActivity.skill.toLowerCase()
      )?.proficiency ?? currentProficiency;

    try {
      const res = await fetch("/api/ai/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate",
          profile: state.profile,
          skillGap: state.skillGap,
          projects: state.projects,
          learningResources: state.learningResources,
          practiceActivities: state.practiceActivities,
          title: activeActivity.title,
          skill: activeActivity.skill,
          proficiency: skillProf,
          activityType: activeActivity.activityType,
          difficulty: activeActivity.difficulty,
          prompt: activeActivity.prompt,
          studentAnswer: answerDraft.trim(),
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        evaluation?: PracticeEvaluation;
        notice?: string;
        error?: string;
      };

      if (!res.ok || !data.evaluation) {
        throw new Error(data.error || "Failed to evaluate practice answer.");
      }

      const duration = Math.max(
        5,
        Math.min(180, Number.parseInt(minutesSpent, 10) || activeActivity.durationMinutes)
      );

      submitPracticeEvaluation(
        activeActivity.id,
        answerDraft.trim(),
        data.evaluation,
        duration
      );
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to evaluate answer."
      );
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Activity Generator + History (5 cols) */}
      <div className="lg:col-span-5 space-y-4">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="font-editorial text-xl">
                Practice Activity Generator
              </CardTitle>
              <ModeBadge mode={aiMode} />
            </div>
            <CardDescription>
              Generate hands-on challenges calibrated to your skill rating.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Target Skill ({currentProficiency}% current)
              </label>
              <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose skill" />
                </SelectTrigger>
                <SelectContent>
                  {skillOptions.map((s) => (
                    <SelectItem key={s.name} value={s.name}>
                      {s.name} ({s.proficiency}%)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium">Activity Type</label>
                <Select
                  value={activityType}
                  onValueChange={(v) =>
                    setActivityType(v as PracticeActivityType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ACTIVITY_TYPE_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium">Difficulty</label>
                <Select
                  value={difficulty}
                  onValueChange={(v) => setDifficulty(v as ProjectDifficulty)}
                >
                  <SelectTrigger className="capitalize">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {savedProjects.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium">
                  Connect to Project (optional)
                </label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">General skill practice</SelectItem>
                    {savedProjects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button
              type="button"
              className="w-full"
              onClick={handleGenerateActivity}
              disabled={generating || evaluating}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Generating Activity...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Practice Activity
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card tone="stone">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
              Practice History ({activities.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[340px] overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-xs text-[var(--muted-foreground)]">
                Generate your first exercise above.
              </p>
            ) : (
              activities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => selectActivity(act)}
                  className={`w-full text-left rounded-lg border p-3 transition-colors space-y-1 cursor-pointer ${
                    act.id === activeActivity?.id
                      ? "border-[#246B50] bg-[#246B50]/5"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[#246B50]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">
                      {act.title}
                    </span>
                    {act.evaluation ? (
                      <Badge
                        variant={
                          act.evaluation.passed ? "success" : "terracotta"
                        }
                      >
                        {act.evaluation.scorePercent}%
                      </Badge>
                    ) : (
                      <Badge variant="outline">Pending</Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {act.skill} · {ACTIVITY_TYPE_LABELS[act.activityType]} ·{" "}
                    {act.durationMinutes}m
                  </p>
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Right: Active Challenge & Evaluation (7 cols) */}
      <div className="lg:col-span-7 space-y-4">
        {notice && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
            {notice}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-[#D77B58]/50 bg-[#D77B58]/10 px-4 py-3 text-sm text-[#A54F30] dark:text-[#F09D7D] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!activeActivity ? (
          <EmptyState
            icon={<Code2 className="h-5 w-5" />}
            title="Practice Workspace Ready"
            description="Choose a target skill and activity type on the left to start practicing and receiving structured feedback."
          />
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="lime">
                    {ACTIVITY_TYPE_LABELS[activeActivity.activityType]}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {activeActivity.difficulty}
                  </Badge>
                  <Badge variant="outline">{activeActivity.skill}</Badge>
                </div>
                <ModeBadge mode={activeActivity.mode} />
              </div>
              <CardTitle className="font-editorial text-2xl pt-1">
                {activeActivity.title}
              </CardTitle>
              <CardDescription>
                Estimated duration: {activeActivity.durationMinutes} min
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/65 p-4 text-sm leading-relaxed whitespace-pre-wrap">
                {activeActivity.prompt}
              </div>

              {activeActivity.hints.length > 0 && (
                <div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowHints((v) => !v)}
                  >
                    <Lightbulb className="h-3.5 w-3.5 text-[#D77B58]" />
                    {showHints ? "Hide Hints" : "Show Hints"}
                  </Button>
                  {showHints && (
                    <ul className="mt-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1 text-xs text-[var(--muted-foreground)]">
                      {activeActivity.hints.map((h, i) => (
                        <li key={i}>• {h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <form onSubmit={handleEvaluateAnswer} className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium">
                    Your Solution / Response
                  </label>
                  <Textarea
                    value={answerDraft}
                    onChange={(e) => setAnswerDraft(e.target.value)}
                    className="min-h-[160px]"
                    placeholder="Write your code snippet, schema, architectural reasoning, or explanation..."
                    disabled={evaluating}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-[var(--muted-foreground)]">
                      Time spent (min):
                    </label>
                    <Input
                      type="number"
                      min={5}
                      max={180}
                      value={minutesSpent}
                      onChange={(e) => setMinutesSpent(e.target.value)}
                      className="w-20 h-8 text-xs"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={evaluating || answerDraft.trim().length < 5}
                  >
                    {evaluating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Evaluating...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        {activeActivity.evaluation
                          ? "Re-Evaluate Answer"
                          : "Submit Answer for Evaluation"}
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {activeActivity.evaluation && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          activeActivity.evaluation.passed
                            ? "success"
                            : "terracotta"
                        }
                      >
                        Score: {activeActivity.evaluation.scorePercent}%
                      </Badge>
                      <span className="text-sm font-semibold">
                        {activeActivity.evaluation.passed
                          ? "Passed Practice Check"
                          : "Keep Iterating"}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm font-medium">
                    {activeActivity.evaluation.evaluationSummary}
                  </p>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#246B50]">
                      Concept Explanation
                    </p>
                    <p className="text-xs text-[var(--foreground)] leading-relaxed">
                      {activeActivity.evaluation.explanation}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                      Correct Approach
                    </p>
                    <p className="text-xs text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">
                      {activeActivity.evaluation.correctApproach}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#D77B58]">
                        Areas for Improvement
                      </p>
                      <ul className="space-y-1 text-xs">
                        {activeActivity.evaluation.areasForImprovement.map(
                          (item, i) => (
                            <li key={i}>• {item}</li>
                          )
                        )}
                      </ul>
                    </div>

                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#246B50]">
                        Recommended Next Exercise
                      </p>
                      <p className="text-xs">
                        {activeActivity.evaluation.recommendedNextExercise}
                      </p>
                    </div>
                  </div>

                  {/* Confirmation-gated Skill Proficiency Update */}
                  {activeActivity.evaluation.passed &&
                    typeof activeActivity.evaluation.suggestedProficiency ===
                      "number" && (
                      <div className="rounded-lg border border-[#246B50]/35 bg-[#246B50]/5 p-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs">
                          <p className="font-semibold text-[var(--foreground)]">
                            {activeActivity.evaluation.proficiencyConfirmed
                              ? `Proficiency updated for ${activeActivity.skill}`
                              : `Ready to record progress in ${activeActivity.skill}?`}
                          </p>
                          <p className="text-[var(--muted-foreground)]">
                            Proficiency only changes when you explicitly confirm after completing an assessment.
                          </p>
                        </div>

                        {activeActivity.evaluation.proficiencyConfirmed ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            Confirmed
                          </Badge>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              confirmPracticeProficiency(
                                activeActivity.id,
                                activeActivity.skill,
                                activeActivity.evaluation!.suggestedProficiency!
                              )
                            }
                          >
                            Confirm Update ({activeActivity.evaluation.suggestedProficiency}%)
                          </Button>
                        )}
                      </div>
                    )}

                  <p className="text-[11px] text-[var(--muted-foreground)]">
                    {activeActivity.evaluation.disclaimer}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
