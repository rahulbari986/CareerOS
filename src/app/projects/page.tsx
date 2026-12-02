"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  FolderKanban,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type {
  AIMode,
  PortfolioProject,
  ProjectDifficulty,
} from "@/types/career";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  EmptyState,
  LoadingCardSkeleton,
  ModeBadge,
} from "@/components/shared/StatusStates";
import { ProjectWorkspaceDialog } from "@/components/projects/ProjectWorkspaceDialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

type ProjectFilter = "all" | "saved" | "in_progress" | "completed";
type DifficultyFilter = "all" | ProjectDifficulty;

export default function ProjectsPage() {
  const {
    state,
    aiMode,
    addGeneratedProjects,
    toggleSaveProject,
    updateProjectDetails,
    deleteProject,
    addProjectMilestone,
    editProjectMilestoneTitle,
    toggleProjectMilestoneTask,
    addRecommendation,
  } = useCareerOS();

  const [filter, setFilter] = useState<ProjectFilter>("all");
  const [difficultyFilter, setDifficultyFilter] =
    useState<DifficultyFilter>("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [missingPrompt, setMissingPrompt] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [pendingDeleteProject, setPendingDeleteProject] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const activeProject = useMemo(
    () => state.projects.find((p) => p.id === activeProjectId) ?? null,
    [state.projects, activeProjectId]
  );

  const filteredProjects = useMemo(() => {
    return state.projects.filter((p) => {
      if (filter === "saved" && !p.saved) return false;
      if (filter === "in_progress" && p.status !== "in_progress") return false;
      if (filter === "completed" && p.status !== "completed") return false;
      if (difficultyFilter !== "all" && p.difficulty !== difficultyFilter)
        return false;
      return true;
    });
  }, [state.projects, filter, difficultyFilter]);

  const completedPortfolio = useMemo(
    () => state.projects.filter((p) => p.status === "completed"),
    [state.projects]
  );

  async function handleGenerateProjects() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setMissingPrompt(null);

    try {
      const res = await fetch("/api/ai/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        projects?: PortfolioProject[];
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate project ideas.");
      }

      if (data.insufficientContext) {
        setMissingPrompt(
          data.missingInformationPrompt ||
            "Please add at least 2 skills and choose a career goal."
        );
        return;
      }

      if (!Array.isArray(data.projects) || data.projects.length === 0) {
        throw new Error("No project ideas returned.");
      }

      addGeneratedProjects(data.projects);
      setFilter("all");

      if (data.notice) {
        setNotice(data.notice);
      }

      const first = data.projects[0];
      if (first) {
        addRecommendation({
          id: `rec-projects-${state.profile.careerGoal.toLowerCase().replace(/\s+/g, "-")}`,
          title: `New Project Idea: ${first.title}`,
          summary: first.careerMatchReason || first.problemStatement,
          actionLabel: "Open Project Builder",
          actionRoute: "/projects",
          createdAt: "",
          mode: data.mode === "live" ? "live" : "demo",
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate projects."
      );
    } finally {
      setLoading(false);
    }
  }

  function getProgressPercent(proj: PortfolioProject): number {
    const tasks = (proj.milestones ?? []).flatMap((m) => m.tasks);
    if (tasks.length === 0) {
      return proj.status === "completed"
        ? 100
        : proj.status === "in_progress"
          ? 35
          : 0;
    }
    const done = tasks.filter((t) => t.completed).length;
    return Math.round((done / tasks.length) * 100);
  }

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <FolderKanban className="h-3.5 w-3.5 text-[#246B50]" />
              Project Builder · Discover → Plan → Build → Showcase
            </span>
            <ModeBadge mode={aiMode} />
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            Portfolio Projects for {state.profile.careerGoal}
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] max-w-2xl">
            Targeted builds closing your skill gaps with editable milestones, roadmap integration, and portfolio links.
          </p>
        </div>

        <Button
          onClick={() => void handleGenerateProjects()}
          disabled={loading}
          className="shrink-0"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating Ideas...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate AI Project Ideas
            </>
          )}
        </Button>
      </header>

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
          title="Complete Your Profile First"
          description={missingPrompt}
          action={
            <Link href="/profile">
              <Button>
                Go to Profile <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          }
        />
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Tabs
          value={filter}
          onValueChange={(v) => setFilter(v as ProjectFilter)}
        >
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">
              All ({state.projects.length})
            </TabsTrigger>
            <TabsTrigger value="saved">
              Saved ({state.projects.filter((p) => p.saved).length})
            </TabsTrigger>
            <TabsTrigger value="in_progress">
              In Progress (
              {state.projects.filter((p) => p.status === "in_progress").length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Portfolio ({completedPortfolio.length})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "beginner", "intermediate", "advanced"] as const).map(
            (lvl) => (
              <Button
                key={lvl}
                type="button"
                size="sm"
                variant={difficultyFilter === lvl ? "default" : "outline"}
                onClick={() => setDifficultyFilter(lvl)}
                className="capitalize"
              >
                {lvl}
              </Button>
            )
          )}
        </div>
      </div>

      {/* Project Grid */}
      {loading ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <LoadingCardSkeleton rows={6} />
          <LoadingCardSkeleton rows={6} />
          <LoadingCardSkeleton rows={6} />
        </div>
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects in this view"
          description="Generate personalized AI project recommendations or switch filters above."
          action={
            <Button onClick={() => void handleGenerateProjects()}>
              <Sparkles className="h-4 w-4" />
              Generate Project Ideas
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {filteredProjects.map((proj) => {
            const pct = getProgressPercent(proj);
            const statusText =
              proj.status === "idea"
                ? "Planned"
                : proj.status === "in_progress"
                  ? "In Progress"
                  : "Completed";

            return (
              <Card
                key={proj.id}
                interactive
                className="flex flex-col justify-between"
              >
                <div>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="capitalize">
                          {proj.difficulty}
                        </Badge>
                        <Badge
                          variant={
                            proj.status === "completed"
                              ? "success"
                              : proj.status === "in_progress"
                                ? "lime"
                                : "outline"
                          }
                        >
                          {statusText}
                        </Badge>
                      </div>
                      <ModeBadge mode={proj.mode} />
                    </div>

                    <CardTitle className="font-editorial text-xl pt-2">
                      {proj.title}
                    </CardTitle>
                    <CardDescription className="leading-relaxed">
                      {proj.problemStatement}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3.5">
                    {proj.careerMatchReason && (
                      <p className="text-xs text-[#246B50] dark:text-[#7CD3AF] leading-relaxed">
                        {proj.careerMatchReason}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {proj.techStack.slice(0, 5).map((tech) => (
                        <Badge key={tech} variant="outline">
                          {tech}
                        </Badge>
                      ))}
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                        <span>
                          {(proj.milestones ?? []).length} milestones
                          {proj.estimatedDuration
                            ? ` · ${proj.estimatedDuration}`
                            : ""}
                        </span>
                        <span className="tabular-nums font-medium text-[var(--foreground)]">
                          {pct}%
                        </span>
                      </div>
                      <Progress value={pct} />
                    </div>
                  </CardContent>
                </div>

                <CardFooter className="gap-2 pt-2 border-t border-[var(--border)]">
                  <Button
                    type="button"
                    size="sm"
                    className="flex-1"
                    onClick={() => setActiveProjectId(proj.id)}
                  >
                    Open Workspace
                  </Button>
                  <Link href={`/learning?projectId=${encodeURIComponent(proj.id)}`}>
                    <Button type="button" size="sm" variant="outline">
                      Learn Stack
                    </Button>
                  </Link>
                  <Button
                    type="button"
                    size="sm"
                    variant={proj.saved ? "secondary" : "outline"}
                    onClick={() => toggleSaveProject(proj.id)}
                    aria-label={proj.saved ? "Unsave project" : "Save project"}
                    title={proj.saved ? "Saved" : "Save project"}
                  >
                    {proj.saved ? (
                      <BookmarkCheck className="h-4 w-4 text-[#246B50]" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setPendingDeleteProject({ id: proj.id, title: proj.title })
                    }
                    aria-label={`Remove ${proj.title}`}
                    className="text-[var(--muted-foreground)] hover:text-[#D77B58]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      {/* Portfolio Presentation Showcase (Completed Projects) */}
      <section className="pt-4 border-t border-[var(--border)] space-y-4">
        <div>
          <h2 className="font-editorial text-2xl font-semibold">
            Portfolio Showcase ({completedPortfolio.length} Completed)
          </h2>
          <p className="text-sm text-[var(--muted-foreground)]">
            Completed projects automatically surface here and feed into your Personal AI Career Agent context.
          </p>
        </div>

        {completedPortfolio.length === 0 ? (
          <EmptyState
            icon={<FolderKanban className="h-5 w-5" />}
            title="No Completed Projects in Portfolio Yet"
            description="Mark a project as Completed inside its Workspace to publish it to your Portfolio Showcase."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {completedPortfolio.map((proj) => (
              <Card key={proj.id} tone="graphite">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge className="bg-[#C8D98A]/20 text-[#C8D98A] border-[#C8D98A]/30">
                      Completed Portfolio Evidence
                    </Badge>
                    <span className="text-xs text-[#B6B9B0] capitalize">
                      {proj.difficulty}
                    </span>
                  </div>
                  <CardTitle className="font-editorial text-xl text-[#F7F6F2] pt-1">
                    {proj.title}
                  </CardTitle>
                  <CardDescription className="text-[#B6B9B0]">
                    {proj.expectedOutcome}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {proj.techStack.map((t) => (
                      <span
                        key={t}
                        className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs text-[#F7F6F2]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {proj.repoUrl && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#C8D98A] hover:underline"
                      >
                        GitHub Repo <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {proj.liveDemoUrl && (
                      <a
                        href={proj.liveDemoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#C8D98A] hover:underline"
                      >
                        Live Demo <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {proj.docsUrl && (
                      <a
                        href={proj.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#C8D98A] hover:underline"
                      >
                        Docs <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {!proj.repoUrl && !proj.liveDemoUrl && !proj.docsUrl && (
                      <button
                        type="button"
                        onClick={() => setActiveProjectId(proj.id)}
                        className="text-[#B6B9B0] underline hover:text-[#F7F6F2] cursor-pointer"
                      >
                        Add your GitHub or demo link in Workspace
                      </button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Project Detail Workspace Dialog */}
      <ProjectWorkspaceDialog
        project={activeProject}
        roadmap={state.roadmap}
        open={Boolean(activeProject)}
        onOpenChange={(open) => {
          if (!open) setActiveProjectId(null);
        }}
        onUpdateDetails={updateProjectDetails}
        onAddMilestone={addProjectMilestone}
        onEditMilestoneTitle={editProjectMilestoneTitle}
        onToggleMilestoneTask={toggleProjectMilestoneTask}
        onDeleteProject={deleteProject}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteProject)}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteProject(null);
        }}
        title="Remove project?"
        description={
          pendingDeleteProject
            ? `Delete "${pendingDeleteProject.title}" and its milestones from Project Builder?`
            : ""
        }
        confirmLabel="Remove Project"
        onConfirm={() => {
          if (pendingDeleteProject) {
            deleteProject(pendingDeleteProject.id);
            setPendingDeleteProject(null);
          }
        }}
      />
    </div>
  );
}
