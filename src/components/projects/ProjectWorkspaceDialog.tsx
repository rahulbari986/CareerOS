"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderKanban,
  Link2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type {
  CareerRoadmap,
  PortfolioProject,
  ProjectStatus,
} from "@/types/career";
import { isValidHttpUrl } from "@/utils/validation";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ProjectWorkspaceDialogProps {
  project: PortfolioProject | null;
  roadmap: CareerRoadmap | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateDetails: (
    projectId: string,
    updates: Partial<
      Pick<
        PortfolioProject,
        | "title"
        | "problemStatement"
        | "realWorldUseCase"
        | "techStack"
        | "skillsPracticed"
        | "startDate"
        | "targetDate"
        | "personalNotes"
        | "repoUrl"
        | "liveDemoUrl"
        | "docsUrl"
        | "status"
        | "saved"
      >
    >
  ) => void;
  onAddMilestone: (
    projectId: string,
    title: string,
    taskTitles?: string[],
    linkedRoadmapTaskId?: string
  ) => void;
  onEditMilestoneTitle: (
    projectId: string,
    milestoneId: string,
    title: string
  ) => void;
  onToggleMilestoneTask: (
    projectId: string,
    milestoneId: string,
    taskId: string
  ) => void;
  onDeleteProject: (projectId: string) => void;
}

export function ProjectWorkspaceDialog({
  project,
  roadmap,
  open,
  onOpenChange,
  onUpdateDetails,
  onAddMilestone,
  onEditMilestoneTitle,
  onToggleMilestoneTask,
  onDeleteProject,
}: ProjectWorkspaceDialogProps) {
  const [editingInfo, setEditingInfo] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [problemDraft, setProblemDraft] = useState("");
  const [useCaseDraft, setUseCaseDraft] = useState("");
  const [techDraft, setTechDraft] = useState("");
  const [skillsDraft, setSkillsDraft] = useState("");

  const [startDateDraft, setStartDateDraft] = useState("");
  const [targetDateDraft, setTargetDateDraft] = useState("");
  const [notesDraft, setNotesDraft] = useState("");
  const [repoUrlDraft, setRepoUrlDraft] = useState("");
  const [demoUrlDraft, setDemoUrlDraft] = useState("");
  const [docsUrlDraft, setDocsUrlDraft] = useState("");
  const [urlErrors, setUrlErrors] = useState<{
    repoUrl?: string;
    demoUrl?: string;
    docsUrl?: string;
  }>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [newMilestoneTitle, setNewMilestoneTitle] = useState("");
  const [newMilestoneTasks, setNewMilestoneTasks] = useState("");
  const [linkedTaskId, setLinkedTaskId] = useState<string>("none");
  const [milestoneError, setMilestoneError] = useState<string | null>(null);
  const [editingMsId, setEditingMsId] = useState<string | null>(null);
  const [editingMsTitle, setEditingMsTitle] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const roadmapProjectTasks = useMemo(() => {
    if (!roadmap) return [];
    return roadmap.phases
      .flatMap((p) => p.weeks)
      .flatMap((w) => w.tasks)
      .filter((t) => !t.completed);
  }, [roadmap]);

  if (!project) return null;

  const milestones = project.milestones ?? [];
  const allTasks = milestones.flatMap((m) => m.tasks);
  const doneTasks = allTasks.filter((t) => t.completed).length;
  const progressPct =
    allTasks.length > 0
      ? Math.round((doneTasks / allTasks.length) * 100)
      : project.status === "completed"
        ? 100
        : project.status === "in_progress"
          ? 35
          : 0;

  function syncDraftsFromProject(p: PortfolioProject) {
    setTitleDraft(p.title);
    setProblemDraft(p.problemStatement);
    setUseCaseDraft(p.realWorldUseCase ?? "");
    setTechDraft(p.techStack.join(", "));
    setSkillsDraft((p.skillsPracticed ?? []).join(", "));
    setStartDateDraft(p.startDate ?? "");
    setTargetDateDraft(p.targetDate ?? "");
    setNotesDraft(p.personalNotes ?? "");
    setRepoUrlDraft(p.repoUrl ?? "");
    setDemoUrlDraft(p.liveDemoUrl ?? "");
    setDocsUrlDraft(p.docsUrl ?? "");
    setUrlErrors({});
    setTitleError(null);
    setMilestoneError(null);
    setSavedNotice(null);
  }

  function handleSavePortfolioAndLinks(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;

    const nextUrlErrors: {
      repoUrl?: string;
      demoUrl?: string;
      docsUrl?: string;
    } = {};

    const normalizeOptionalUrl = (
      key: "repoUrl" | "demoUrl" | "docsUrl",
      label: string,
      val: string
    ): string | undefined => {
      const t = val.trim();
      if (!t) return undefined;
      if (!isValidHttpUrl(t)) {
        nextUrlErrors[key] = `${label} must be a valid http:// or https:// URL.`;
        return undefined;
      }
      return t;
    };

    const repoUrl = normalizeOptionalUrl("repoUrl", "GitHub Repo URL", repoUrlDraft);
    const liveDemoUrl = normalizeOptionalUrl("demoUrl", "Live Demo URL", demoUrlDraft);
    const docsUrl = normalizeOptionalUrl("docsUrl", "Documentation URL", docsUrlDraft);

    if (Object.keys(nextUrlErrors).length > 0) {
      setUrlErrors(nextUrlErrors);
      return;
    }

    setUrlErrors({});
    onUpdateDetails(project.id, {
      startDate: startDateDraft || undefined,
      targetDate: targetDateDraft || undefined,
      personalNotes: notesDraft.trim() || undefined,
      repoUrl,
      liveDemoUrl,
      docsUrl,
      saved: true,
    });

    setSavedNotice("Project schedule, notes, and portfolio links saved.");
    setTimeout(() => setSavedNotice(null), 3000);
  }

  function handleSaveCoreInfo(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    if (!titleDraft.trim()) {
      setTitleError("Enter a project title.");
      return;
    }
    setTitleError(null);
    onUpdateDetails(project.id, {
      title: titleDraft.trim(),
      problemStatement: problemDraft.trim() || project.problemStatement,
      realWorldUseCase: useCaseDraft.trim() || undefined,
      techStack: techDraft
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      skillsPracticed: skillsDraft
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      saved: true,
    });
    setEditingInfo(false);
    setSavedNotice("Project overview updated.");
  }

  function handleCreateMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!project) return;
    if (!newMilestoneTitle.trim()) {
      setMilestoneError("Enter a milestone title.");
      return;
    }
    setMilestoneError(null);
    const taskList = newMilestoneTasks
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onAddMilestone(
      project.id,
      newMilestoneTitle,
      taskList,
      linkedTaskId !== "none" ? linkedTaskId : undefined
    );
    setNewMilestoneTitle("");
    setNewMilestoneTasks("");
    setLinkedTaskId("none");
  }

  const statusLabel = (s: ProjectStatus) =>
    s === "idea" ? "Planned" : s === "in_progress" ? "In Progress" : "Completed";

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (next && project) {
            syncDraftsFromProject(project);
            setEditingInfo(false);
            setTitleError(null);
          }
          onOpenChange(next);
        }}
      >
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-1.5 pr-6">
            <Badge variant="outline">{project.difficulty}</Badge>
            <Badge
              variant={
                project.status === "completed"
                  ? "success"
                  : project.status === "in_progress"
                    ? "lime"
                    : "outline"
              }
            >
              {statusLabel(project.status)}
            </Badge>
            {project.estimatedDuration && (
              <Badge variant="outline">{project.estimatedDuration}</Badge>
            )}
          </div>

          <DialogTitle className="font-editorial text-2xl pt-2">
            {project.title}
          </DialogTitle>
          <DialogDescription>
            {project.careerMatchReason ||
              "Structured project planning, milestones, and portfolio evidence."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 1. Status & Progress Tracking */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Build Progress ({doneTasks}/{allTasks.length} checklist tasks)
                </p>
                <p className="text-lg font-semibold tabular-nums text-[#246B50]">
                  {progressPct}% complete
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Select
                  value={project.status}
                  onValueChange={(val) =>
                    onUpdateDetails(project.id, {
                      status: val as ProjectStatus,
                      saved: true,
                    })
                  }
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="idea">Planned</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    syncDraftsFromProject(project);
                    setEditingInfo((v) => !v);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {editingInfo ? "Close Edit" : "Edit Details"}
                </Button>
              </div>
            </div>
            <Progress value={progressPct} />
          </div>

          {/* Editable Core Info Form */}
          {editingInfo ? (
            <form
              onSubmit={handleSaveCoreInfo}
              noValidate
              className="rounded-xl border border-[var(--border)] p-4 space-y-3"
            >
              <h4 className="text-sm font-semibold">Edit Project Details</h4>
              <div className="space-y-1">
                <label htmlFor="project-title-draft" className="text-xs font-medium">
                  Project Title <span className="text-[#A54F30]">*</span>
                </label>
                <Input
                  id="project-title-draft"
                  value={titleDraft}
                  onChange={(e) => {
                    setTitleDraft(e.target.value);
                    setTitleError(null);
                  }}
                  aria-invalid={Boolean(titleError)}
                  aria-describedby={titleError ? "project-title-draft-error" : undefined}
                  className={cn(titleError && INVALID_FIELD_CLASS)}
                />
                <FieldError id="project-title-draft-error" message={titleError} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Problem Statement</label>
                <Textarea
                  value={problemDraft}
                  onChange={(e) => setProblemDraft(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Real-World Use Case</label>
                <Input
                  value={useCaseDraft}
                  onChange={(e) => setUseCaseDraft(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Tech Stack (comma-separated)
                  </label>
                  <Input
                    value={techDraft}
                    onChange={(e) => setTechDraft(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium">
                    Skills Practiced (comma-separated)
                  </label>
                  <Input
                    value={skillsDraft}
                    onChange={(e) => setSkillsDraft(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingInfo(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  <Save className="h-4 w-4" />
                  Save Project Details
                </Button>
              </div>
            </form>
          ) : (
            /* 2 & 3. Problem Statement, Architecture & Stack */
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Problem &amp; Real-World Use Case
                </p>
                <p className="text-sm leading-relaxed">
                  {project.problemStatement}
                </p>
                {project.realWorldUseCase && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Use case: {project.realWorldUseCase}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[var(--border)] p-4 space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">
                    Architecture &amp; Tech Stack
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.map((t) => (
                      <Badge key={t} variant="outline">
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>
                {project.skillsPracticed &&
                  project.skillsPracticed.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)] mb-1.5">
                        Skills Practiced
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {project.skillsPracticed.map((s) => (
                          <Badge key={s} variant="default">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          )}

          {/* 4 & 5. Development Milestones & Task Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-editorial text-lg font-semibold">
                Development Milestones &amp; Tasks
              </h4>
              <span className="text-xs text-[var(--muted-foreground)]">
                Completing linked milestones updates your 90-Day Roadmap.
              </span>
            </div>

            {milestones.map((ms) => (
              <div
                key={ms.id}
                className="rounded-xl border border-[var(--border)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  {editingMsId === ms.id ? (
                    <div className="flex items-center gap-2 flex-1">
                      <Input
                        value={editingMsTitle}
                        onChange={(e) => setEditingMsTitle(e.target.value)}
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          onEditMilestoneTitle(
                            project.id,
                            ms.id,
                            editingMsTitle
                          );
                          setEditingMsId(null);
                        }}
                      >
                        Save
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold">{ms.title}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsId(ms.id);
                          setEditingMsTitle(ms.title);
                        }}
                        aria-label={`Edit milestone ${ms.title}`}
                        className="text-[var(--muted-foreground)] hover:text-[#246B50] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    {ms.linkedRoadmapTaskId && (
                      <Link href="/roadmap">
                        <Badge variant="lime">Roadmap Linked</Badge>
                      </Link>
                    )}
                    <Badge variant={ms.completed ? "success" : "outline"}>
                      {ms.completed ? "Milestone Done" : "In Progress"}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-1.5 pl-1">
                  {ms.tasks.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        onToggleMilestoneTask(project.id, ms.id, t.id)
                      }
                      className="w-full text-left flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-[var(--secondary)]/60 transition-colors cursor-pointer"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#246B50] shrink-0" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--muted-foreground)] shrink-0" />
                      )}
                      <span
                        className={
                          t.completed
                            ? "text-xs line-through text-[var(--muted-foreground)]"
                            : "text-xs text-[var(--foreground)]"
                        }
                      >
                        {t.title}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Add Milestone Form */}
            <form
              onSubmit={handleCreateMilestone}
              noValidate
              className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)]/50 p-3.5 space-y-2.5"
            >
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                Add Development Milestone
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div className="space-y-1">
                  <Input
                    value={newMilestoneTitle}
                    onChange={(e) => {
                      setNewMilestoneTitle(e.target.value);
                      setMilestoneError(null);
                    }}
                    placeholder="Milestone title (e.g., Auth & Persistence)"
                    aria-label="Milestone title"
                    aria-invalid={Boolean(milestoneError)}
                    aria-describedby={
                      milestoneError ? "project-milestone-title-error" : undefined
                    }
                    className={cn(milestoneError && INVALID_FIELD_CLASS)}
                  />
                  <FieldError
                    id="project-milestone-title-error"
                    message={milestoneError}
                  />
                </div>
                <Input
                  value={newMilestoneTasks}
                  onChange={(e) => setNewMilestoneTasks(e.target.value)}
                  placeholder="Tasks comma-separated (optional)"
                  aria-label="Milestone tasks"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {roadmapProjectTasks.length > 0 ? (
                  <Select value={linkedTaskId} onValueChange={setLinkedTaskId}>
                    <SelectTrigger className="sm:w-72">
                      <SelectValue placeholder="Link to Roadmap Task (optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">
                        No roadmap task link
                      </SelectItem>
                      {roadmapProjectTasks.slice(0, 10).map((rt) => (
                        <SelectItem key={rt.id} value={rt.id}>
                          {rt.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <span />
                )}
                <Button type="submit" size="sm" variant="secondary">
                  <Plus className="h-3.5 w-3.5" />
                  Add Milestone
                </Button>
              </div>
            </form>
          </div>

          {/* 6 & 7. Schedule, Personal Notes & User-Supplied Portfolio Links */}
          <form
            onSubmit={handleSavePortfolioAndLinks}
            noValidate
            className="rounded-xl border border-[var(--border)] p-4 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-editorial text-lg font-semibold flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-[#246B50]" />
                Portfolio Links, Dates &amp; Notes
              </h4>
              <span className="text-xs text-[var(--muted-foreground)]">
                Only URLs you enter are displayed.
              </span>
            </div>

            {savedNotice && (
              <div
                role="status"
                className="rounded-lg border border-[#246B50]/40 bg-[#246B50]/10 px-3 py-2 text-xs text-[#1D5741] dark:text-[#7CD3AF]"
              >
                {savedNotice}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-medium">Start Date</label>
                <Input
                  type="date"
                  value={startDateDraft}
                  onChange={(e) => setStartDateDraft(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium">Target Completion</label>
                <Input
                  type="date"
                  value={targetDateDraft}
                  onChange={(e) => setTargetDateDraft(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label htmlFor="project-repo-url" className="text-xs font-medium">
                  GitHub Repo URL
                </label>
                <Input
                  id="project-repo-url"
                  value={repoUrlDraft}
                  onChange={(e) => {
                    setRepoUrlDraft(e.target.value);
                    setUrlErrors((prev) => ({ ...prev, repoUrl: undefined }));
                  }}
                  placeholder="https://github.com/..."
                  aria-invalid={Boolean(urlErrors.repoUrl)}
                  aria-describedby={
                    urlErrors.repoUrl ? "project-repo-url-error" : undefined
                  }
                  className={cn(urlErrors.repoUrl && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="project-repo-url-error"
                  message={urlErrors.repoUrl}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="project-demo-url" className="text-xs font-medium">
                  Live Demo URL
                </label>
                <Input
                  id="project-demo-url"
                  value={demoUrlDraft}
                  onChange={(e) => {
                    setDemoUrlDraft(e.target.value);
                    setUrlErrors((prev) => ({ ...prev, demoUrl: undefined }));
                  }}
                  placeholder="https://..."
                  aria-invalid={Boolean(urlErrors.demoUrl)}
                  aria-describedby={
                    urlErrors.demoUrl ? "project-demo-url-error" : undefined
                  }
                  className={cn(urlErrors.demoUrl && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="project-demo-url-error"
                  message={urlErrors.demoUrl}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="project-docs-url" className="text-xs font-medium">
                  Documentation URL
                </label>
                <Input
                  id="project-docs-url"
                  value={docsUrlDraft}
                  onChange={(e) => {
                    setDocsUrlDraft(e.target.value);
                    setUrlErrors((prev) => ({ ...prev, docsUrl: undefined }));
                  }}
                  placeholder="https://..."
                  aria-invalid={Boolean(urlErrors.docsUrl)}
                  aria-describedby={
                    urlErrors.docsUrl ? "project-docs-url-error" : undefined
                  }
                  className={cn(urlErrors.docsUrl && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="project-docs-url-error"
                  message={urlErrors.docsUrl}
                />
              </div>
            </div>

            {(project.repoUrl || project.liveDemoUrl || project.docsUrl) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {project.repoUrl && (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[#246B50] hover:underline"
                  >
                    <Link2 className="h-3 w-3" /> GitHub Repo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {project.liveDemoUrl && (
                  <a
                    href={project.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[#246B50] hover:underline"
                  >
                    <Link2 className="h-3 w-3" /> Live Demo
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {project.docsUrl && (
                  <a
                    href={project.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[#246B50] hover:underline"
                  >
                    <Link2 className="h-3 w-3" /> Documentation
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-medium">Personal Build Notes</label>
              <Textarea
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Architecture trade-offs, blockers, or demo script notes..."
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-[#A54F30] hover:text-rose-700"
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Project
              </Button>
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Portfolio Details
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      open={confirmDeleteOpen}
      onOpenChange={setConfirmDeleteOpen}
      title="Remove project?"
      description={`Delete "${project.title}" and its milestones from Project Builder?`}
      confirmLabel="Remove Project"
      onConfirm={() => {
        onDeleteProject(project.id);
        setConfirmDeleteOpen(false);
        onOpenChange(false);
      }}
    />
    </>
  );
}
