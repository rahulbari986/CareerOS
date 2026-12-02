"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, ResumeReviewResult } from "@/types/career";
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
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { LoadingCardSkeleton, ModeBadge } from "@/components/shared/StatusStates";

export function ResumeReviewTab() {
  const { state, setResumeReview, acceptResumeBullet } = useCareerOS();

  const [targetRole, setTargetRole] = useState(state.profile.careerGoal);
  const [resumeText, setResumeText] = useState(() => {
    const exp = state.profile.experience.join("\n- ");
    const proj = state.profile.projectsSummary.join("\n- ");
    return `${state.profile.name} — ${state.profile.degree} in ${state.profile.branch} (${state.profile.academicYear})\n\nExperience:\n- ${exp}\n\nProjects:\n- ${proj}`;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const review = state.resumeReview;

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !file.name.endsWith(".txt") &&
      !file.name.endsWith(".md") &&
      !file.type.startsWith("text/")
    ) {
      setError(
        "Browser upload supports plain text (.txt) or Markdown (.md) resumes. For PDF/DOCX, paste your resume text below."
      );
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setResumeText(reader.result);
        setError(null);
      }
    };
    reader.readAsText(file);
  }

  async function handleAnalyzeResume(e: React.FormEvent) {
    e.preventDefault();
    if (!targetRole.trim() || targetRole.trim().length < 2) {
      setError("Enter a target role before analysing your resume.");
      return;
    }
    if (resumeText.trim().length < 20) {
      setError("Enter at least 20 characters of resume content.");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch("/api/ai/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "review_resume",
          profile: state.profile,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          resumeText: resumeText.trim(),
          targetRole: targetRole.trim() || state.profile.careerGoal,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        review?: ResumeReviewResult;
        notice?: string;
        error?: string;
      };

      if (!res.ok || !data.review) {
        throw new Error(data.error || "Failed to review resume.");
      }

      setResumeReview(data.review);
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resume review failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* Left: Resume Input (5 cols) */}
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="font-editorial text-xl flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#246B50]" />
            Resume Input
          </CardTitle>
          <CardDescription>
            Paste your resume text or upload a <code>.txt</code> / <code>.md</code> file. CareerOS never invents unverified metrics or experience.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAnalyzeResume} noValidate className="space-y-4">
            {error && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="rr-role" className="text-xs font-medium">
                Target Role <span aria-hidden="true">*</span>
              </label>
              <Input
                id="rr-role"
                value={targetRole}
                onChange={(e) => {
                  setTargetRole(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g., AI Full-Stack Engineer"
                aria-invalid={Boolean(error && targetRole.trim().length < 2)}
                aria-describedby={
                  error && targetRole.trim().length < 2 ? "rr-role-err" : undefined
                }
                className={
                  error && targetRole.trim().length < 2
                    ? INVALID_FIELD_CLASS
                    : undefined
                }
              />
              <FieldError
                id="rr-role-err"
                message={
                  error && targetRole.trim().length < 2
                    ? "Enter a target role."
                    : undefined
                }
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="rr-text" className="text-xs font-medium">
                  Resume Content <span aria-hidden="true">*</span>
                </label>
                <label className="inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload .txt / .md
                  <input
                    type="file"
                    accept=".txt,.md,text/plain,text/markdown"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
              <Textarea
                id="rr-text"
                value={resumeText}
                onChange={(e) => {
                  setResumeText(e.target.value);
                  if (error) setError(null);
                }}
                className={`min-h-[240px] font-mono text-xs ${
                  error && resumeText.trim().length < 20
                    ? INVALID_FIELD_CLASS
                    : ""
                }`}
                aria-invalid={Boolean(error && resumeText.trim().length < 20)}
                aria-describedby={
                  error && resumeText.trim().length < 20
                    ? "rr-text-err"
                    : undefined
                }
                placeholder="Paste experience, projects, and skills bullets here..."
              />
              <FieldError
                id="rr-text-err"
                message={
                  error && resumeText.trim().length < 20
                    ? "Enter at least 20 characters of resume content."
                    : undefined
                }
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Reviewing Resume...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze &amp; Improve Resume
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Right: Structured Feedback & Bullet Improvements (7 cols) */}
      <div className="lg:col-span-7 space-y-4">
        {notice && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
            {notice}
          </div>
        )}

        {loading ? (
          <LoadingCardSkeleton rows={7} />
        ) : !review ? (
          <Card tone="stone">
            <CardContent className="p-8 text-center space-y-2">
              <h3 className="font-editorial text-xl font-semibold">
                Structured Resume Feedback
              </h3>
              <p className="text-sm text-[var(--muted-foreground)] max-w-md mx-auto">
                Submit your resume text on the left to identify missing role keywords, weak descriptions, and confirmable bullet-point rewrites.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="font-editorial text-xl">
                  Review for {review.targetRole}
                </CardTitle>
                <ModeBadge mode={review.mode} />
              </div>
              <CardDescription>{review.overallSummary}</CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] p-3.5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#246B50]">
                    Strengths
                  </p>
                  <ul className="space-y-1 text-xs">
                    {review.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--border)] p-3.5 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#D77B58]">
                    Missing Skills / Weak Spots
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {review.missingSkills.map((m) => (
                      <Badge key={m} variant="terracotta">
                        {m}
                      </Badge>
                    ))}
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--muted-foreground)] pt-1">
                    {review.weakDescriptions.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Suggested Bullet Improvements (Confirm Before Accepting)
                </h4>
                {review.improvedBullets.map((b, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/50 p-4 space-y-2.5"
                  >
                    <p className="text-xs text-[var(--muted-foreground)] line-through">
                      Original: {b.original}
                    </p>
                    <p className="text-sm font-medium text-[var(--foreground)]">
                      {b.improved}
                    </p>
                    <p className="text-xs text-[#246B50] dark:text-[#7CD3AF]">
                      Why: {b.reason}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={b.accepted ? "secondary" : "default"}
                        disabled={Boolean(b.accepted)}
                        onClick={() => acceptResumeBullet(idx)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {b.accepted
                          ? "Added to Profile Projects"
                          : "Accept into Profile"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void navigator.clipboard?.writeText(b.improved);
                          setCopiedIdx(idx);
                          setTimeout(() => setCopiedIdx(null), 2000);
                        }}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copiedIdx === idx ? "Copied" : "Copy Bullet"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
