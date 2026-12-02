"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Mic, Send, Sparkles } from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type {
  AIMode,
  MockInterviewEvaluation,
  MockInterviewTurn,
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
import { ModeBadge } from "@/components/shared/StatusStates";

export function MockInterviewTab() {
  const { state, addInterviewTurn, updateInterviewTurn } = useCareerOS();

  const [targetRole, setTargetRole] = useState(state.profile.careerGoal);
  const [difficulty, setDifficulty] =
    useState<ProjectDifficulty>("intermediate");
  const [questionType, setQuestionType] =
    useState<"technical" | "behavioral">("technical");

  const [activeTurnId, setActiveTurnId] = useState<string | null>(null);
  const [answerDraft, setAnswerDraft] = useState("");
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const history = state.interviewHistory ?? [];
  const activeTurn =
    history.find((t) => t.id === activeTurnId) ?? history[0] ?? null;

  async function handleGenerateQuestion() {
    setGenerating(true);
    setError(null);
    setAnswerDraft("");

    try {
      const res = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_question",
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          projects: state.projects,
          targetRole: targetRole.trim() || state.profile.careerGoal,
          difficulty,
          questionType,
          previousQuestions: history.map((h) => h.question).slice(0, 8),
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        question?: string;
        focusArea?: string;
        error?: string;
      };

      if (!res.ok || !data.question) {
        throw new Error(data.error || "Failed to generate interview question.");
      }

      const newTurn: MockInterviewTurn = {
        id: `int-${Date.now()}`,
        targetRole: targetRole.trim() || state.profile.careerGoal,
        difficulty,
        questionType,
        question: data.question,
        mode: data.mode === "live" ? "live" : "demo",
        createdAt: new Date().toISOString(),
      };

      addInterviewTurn(newTurn);
      setActiveTurnId(newTurn.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to start question."
      );
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmitAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTurn || answerDraft.trim().length < 5) {
      setError("Please write a brief answer before submitting for evaluation.");
      return;
    }

    setEvaluating(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "evaluate_answer",
          profile: state.profile,
          skillGap: state.skillGap,
          projects: state.projects,
          targetRole: activeTurn.targetRole,
          difficulty: activeTurn.difficulty,
          question: activeTurn.question,
          studentAnswer: answerDraft.trim(),
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        evaluation?: MockInterviewEvaluation;
        error?: string;
      };

      if (!res.ok || !data.evaluation) {
        throw new Error(data.error || "Failed to evaluate interview answer.");
      }

      updateInterviewTurn(
        activeTurn.id,
        answerDraft.trim(),
        data.evaluation
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Evaluation request failed."
      );
    } finally {
      setEvaluating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <Card tone="stone">
        <CardContent className="p-4 grid gap-3 sm:grid-cols-12 items-end">
          <div className="sm:col-span-4 space-y-1">
            <label className="text-xs font-medium">Target Role</label>
            <Input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label className="text-xs font-medium">Difficulty</label>
            <Select
              value={difficulty}
              onValueChange={(v) => setDifficulty(v as ProjectDifficulty)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-medium">Focus</label>
            <Select
              value={questionType}
              onValueChange={(v) =>
                setQuestionType(v as "technical" | "behavioral")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="technical">Technical</SelectItem>
                <SelectItem value="behavioral">Behavioural</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="sm:col-span-3">
            <Button
              type="button"
              className="w-full"
              disabled={generating}
              onClick={() => void handleGenerateQuestion()}
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing...
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Ask Interview Question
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

      {/* Active Question & Evaluation */}
      {activeTurn ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Badge variant="outline" className="capitalize">
                  {activeTurn.questionType}
                </Badge>
                <Badge variant="lime" className="capitalize">
                  {activeTurn.difficulty}
                </Badge>
              </div>
              <ModeBadge mode={activeTurn.mode} />
            </div>
            <CardTitle className="font-editorial text-xl pt-2 leading-snug">
              {activeTurn.question}
            </CardTitle>
            <CardDescription>
              Role: {activeTurn.targetRole}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {activeTurn.evaluation ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
                  <p className="font-semibold mb-1">Your Answer:</p>
                  <p className="text-[var(--foreground)] whitespace-pre-wrap">
                    {activeTurn.studentAnswer}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border border-[var(--border)] p-3">
                    <p className="text-xl font-semibold text-[#246B50] tabular-nums">
                      {activeTurn.evaluation.clarityScore}/5
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Clarity
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] p-3">
                    <p className="text-xl font-semibold text-[#246B50] tabular-nums">
                      {activeTurn.evaluation.correctnessScore}/5
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Correctness
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] p-3">
                    <p className="text-xl font-semibold text-[#246B50] tabular-nums">
                      {activeTurn.evaluation.depthScore}/5
                    </p>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Depth
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#246B50]">Strengths</p>
                    {activeTurn.evaluation.strengths.map((s, i) => (
                      <p key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#246B50] shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </p>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#D77B58]">Improvements</p>
                    {activeTurn.evaluation.improvements.map((imp, i) => (
                      <p key={i}>• {imp}</p>
                    ))}
                  </div>
                </div>

                <div className="surface-graphite rounded-xl p-4 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C8D98A]">
                    Suggested Stronger Answer
                  </p>
                  <p className="text-xs text-[#F7F6F2] leading-relaxed">
                    {activeTurn.evaluation.suggestedAnswer}
                  </p>
                  <p className="text-[11px] text-[#B6B9B0] pt-1">
                    {activeTurn.evaluation.disclaimer}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <Textarea
                  value={answerDraft}
                  onChange={(e) => setAnswerDraft(e.target.value)}
                  className="min-h-[140px]"
                  placeholder="Write your answer clearly — explain architecture, trade-offs, or STAR examples from your projects..."
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={evaluating}>
                    {evaluating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Evaluating Answer...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit Answer for Evaluation
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card tone="stone">
          <CardContent className="p-8 text-center space-y-2">
            <Sparkles className="h-6 w-6 text-[#246B50] mx-auto" />
            <h3 className="font-editorial text-xl font-semibold">
              Role-Specific Mock Interview Practice
            </h3>
            <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
              Choose your target role, difficulty, and focus above, then click{" "}
              <strong>Ask Interview Question</strong> to practice one question at a time.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Practice History */}
      {history.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
            Practice History ({history.length})
          </h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {history.map((turn) => (
              <button
                key={turn.id}
                type="button"
                onClick={() => setActiveTurnId(turn.id)}
                className="text-left rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 hover:border-[#246B50]/50 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--muted-foreground)]">
                  <span>
                    {turn.questionType} · {turn.difficulty}
                  </span>
                  <span>
                    {turn.evaluation
                      ? `Clarity ${turn.evaluation.clarityScore}/5`
                      : "Pending Answer"}
                  </span>
                </div>
                <p className="text-xs font-medium truncate mt-1">
                  {turn.question}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
