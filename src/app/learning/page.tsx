"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  GraduationCap,
  Map as MapIcon,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useCareerOS } from "@/hooks/useCareerOS";
import type { AIMode, LearningResourceItem } from "@/types/career";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  LoadingCardSkeleton,
} from "@/components/shared/StatusStates";
import { ProfileEmptyGate } from "@/components/shared/ProfileRequiredBanner";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { LearningResourceDialog } from "@/components/learning/LearningResourceDialog";
import { PracticeStudioTab } from "@/components/learning/PracticeStudioTab";

type LearningTab = "recommended" | "my_learning" | "completed" | "practice";

function LearningHubContent() {
  const searchParams = useSearchParams();
  const initialSkill = searchParams.get("skill") ?? "";
  const initialProjectId = searchParams.get("projectId") ?? "";
  const initialTaskId = searchParams.get("taskId") ?? "";
  const initialTabParam = searchParams.get("tab");

  const {
    state,
    metrics,
    nextLearningAction,
    isHydrated,
    isProfileSet,
    addGeneratedLearningRecommendations,
    updateLearningResource,
    setLearningResourceStatus,
    removeLearningResource,
  } = useCareerOS();

  const [tab, setTab] = useState<LearningTab>(
    initialTabParam === "practice"
      ? "practice"
      : initialTabParam === "my_learning"
        ? "my_learning"
        : initialTabParam === "completed"
          ? "completed"
          : "recommended"
  );
  const [searchQuery, setSearchQuery] = useState(initialSkill);
  const [focusTarget, setFocusTarget] = useState(
    initialProjectId
      ? `project:${initialProjectId}`
      : initialSkill
        ? `skill:${initialSkill}`
        : "all"
  );

  const [loadingRecs, setLoadingRecs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingResource, setEditingResource] =
    useState<LearningResourceItem | null>(null);
  const [openNotesId, setOpenNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [practicePrefillSkill, setPracticePrefillSkill] =
    useState(initialSkill);
  const [pendingDeleteResource, setPendingDeleteResource] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const resources = useMemo(
    () => state.learningResources ?? [],
    [state.learningResources]
  );

  const skillOptions = useMemo(() => {
    const gaps = (state.skillGap?.items ?? [])
      .filter((i) => i.status !== "mastered")
      .map((i) => i.skill);
    return Array.from(new Set(gaps));
  }, [state.skillGap]);

  const savedProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  const roadmapTaskTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of state.roadmap?.phases ?? []) {
      for (const w of p.weeks) {
        for (const t of w.tasks) {
          map.set(t.id, `W${w.weekNumber}: ${t.title}`);
        }
      }
    }
    return map;
  }, [state.roadmap]);

  const projectTitleMap = useMemo(
    () => new Map(state.projects.map((p) => [p.id, p.title])),
    [state.projects]
  );

  const filteredByQuery = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.skillCovered.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [resources, searchQuery]);

  const recommendedList = useMemo(
    () => filteredByQuery.filter((r) => r.status === "recommended"),
    [filteredByQuery]
  );
  const myLearningList = useMemo(
    () =>
      filteredByQuery.filter(
        (r) => r.status === "saved" || r.status === "in_progress"
      ),
    [filteredByQuery]
  );
  const completedList = useMemo(
    () => filteredByQuery.filter((r) => r.status === "completed"),
    [filteredByQuery]
  );

  async function handleGenerateRecommendations() {
    setLoadingRecs(true);
    setError(null);
    setNotice(null);

    const focusSkill = focusTarget.startsWith("skill:")
      ? focusTarget.slice(6)
      : undefined;
    const focusProjectId = focusTarget.startsWith("project:")
      ? focusTarget.slice(8)
      : undefined;

    try {
      const res = await fetch("/api/ai/learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: state.profile,
          assessment: state.assessment,
          skillGap: state.skillGap,
          roadmap: state.roadmap,
          projects: state.projects,
          learningResources: state.learningResources,
          practiceActivities: state.practiceActivities,
          focusSkill,
          focusProjectId,
        }),
      });

      const data = (await res.json()) as {
        mode?: AIMode;
        insufficientContext?: boolean;
        missingInformationPrompt?: string;
        recommendations?: LearningResourceItem[];
        notice?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(
          data.error || "Failed to generate learning recommendations."
        );
      }

      if (data.insufficientContext) {
        setError(
          data.missingInformationPrompt ||
            "Complete at least 2 skills and a career goal first."
        );
        return;
      }

      addGeneratedLearningRecommendations(data.recommendations ?? []);
      setTab("recommended");
      if (data.notice) setNotice(data.notice);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate personalized recommendations."
      );
    } finally {
      setLoadingRecs(false);
    }
  }

  function handleMarkStatus(
    item: LearningResourceItem,
    status: "saved" | "in_progress" | "completed"
  ) {
    const res = setLearningResourceStatus(item.id, status);
    if (status === "completed") {
      setSyncMessage(
        res.syncedTaskTitle
          ? `Completed "${item.title}" (${Math.max(item.loggedMinutes, item.estimatedMinutes)} min logged) and synced roadmap task: "${res.syncedTaskTitle}".`
          : `Completed "${item.title}" and logged learning duration. Practice or confirm skill readiness when ready.`
      );
    } else if (status === "saved") {
      setSyncMessage(`Saved "${item.title}" to My Learning.`);
    } else {
      setSyncMessage(`Marked "${item.title}" In Progress.`);
    }
  }

  function handleLogDuration(item: LearningResourceItem, addMinutes: number) {
    updateLearningResource(item.id, {
      loggedMinutes: (item.loggedMinutes || 0) + addMinutes,
    });
    if (item.status === "saved") {
      setLearningResourceStatus(
        item.id,
        "in_progress",
        (item.loggedMinutes || 0) + addMinutes
      );
    }
  }

  function openNotesEditor(item: LearningResourceItem) {
    if (openNotesId === item.id) {
      setOpenNotesId(null);
      return;
    }
    setOpenNotesId(item.id);
    setNotesDraft(item.personalNotes ?? "");
  }

  function saveInlineNotes(item: LearningResourceItem) {
    updateLearningResource(item.id, { personalNotes: notesDraft.trim() });
    setOpenNotesId(null);
    setSyncMessage(`Saved study notes for "${item.title}".`);
  }

  function openPracticeForSkill(skillName: string) {
    setPracticePrefillSkill(skillName);
    setTab("practice");
  }

  const totalHours = Math.round((metrics.totalLearningMinutes / 60) * 10) / 10;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between pb-4 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-[var(--muted-foreground)]">
              <GraduationCap className="h-3.5 w-3.5 text-[#246B50]" />
              Guided Learning Workspace
            </span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight">
            Personal Learning Hub
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] max-w-2xl">
            Curated study resources and practice drills for{" "}
            <strong className="text-[var(--foreground)]">
              {state.profile.careerGoal || "your career goal"}
            </strong>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            pill
            onClick={() => {
              setEditingResource(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Resource
          </Button>
          <Button
            type="button"
            variant="ai"
            pill
            loading={loadingRecs}
            onClick={handleGenerateRecommendations}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Recommend Learning
          </Button>
        </div>
      </header>

      {isHydrated && !isProfileSet ? (
        <ProfileEmptyGate moduleName="Personal Learning Hub" />
      ) : (
        <>

      {/* Telemetry & Guided Learning Path */}
      <section className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="font-editorial text-lg">
              Structured Learning Path
            </CardTitle>
            <CardDescription>
              Identify Skill Gap → Recommend Resource → Learn → Practise → Complete &amp; Sync
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-2.5">
                <p className="font-editorial text-2xl font-semibold tabular-nums">
                  {metrics.learningCompletedCount}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Completed
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-2.5">
                <p className="font-editorial text-2xl font-semibold tabular-nums">
                  {metrics.learningSavedCount}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  In My Learning
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-2.5">
                <p className="font-editorial text-2xl font-semibold tabular-nums">
                  {totalHours}h
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  {metrics.totalLearningMinutes} min logged
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 p-2.5">
                <p className="font-editorial text-2xl font-semibold tabular-nums">
                  {metrics.practiceCompletedCount}
                </p>
                <p className="text-[11px] text-[var(--muted-foreground)]">
                  Practice Done
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--muted-foreground)]">
              <Badge variant="outline">
                1. {skillOptions.length} Open Gaps
              </Badge>
              <span>→</span>
              <Badge variant="outline">
                2. {recommendedList.length} Recommended
              </Badge>
              <span>→</span>
              <Badge variant="lime">
                3. {metrics.learningInProgressCount} Learning
              </Badge>
              <span>→</span>
              <Badge variant="outline">
                4. {metrics.practiceCompletedCount} Practised
              </Badge>
              <span>→</span>
              <Badge variant="success">
                5. {metrics.learningCompletedCount} Completed
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card tone="graphite" className="lg:col-span-5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C8D98A]">
                Next Learning Action · {nextLearningAction.estimatedTime}
              </span>
              <Link
                href="/roadmap"
                className="text-[11px] text-[#F7F6F2] underline hover:text-[#C8D98A]"
              >
                View Roadmap
              </Link>
            </div>
            <CardTitle className="font-editorial text-lg text-[#F7F6F2]">
              {nextLearningAction.title}
            </CardTitle>
            <CardDescription className="text-[#B6B9B0]">
              {nextLearningAction.whyItMatters}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              className="bg-[#C8D98A] text-[#252923] hover:bg-[#b8ca76]"
              onClick={() => setTab("my_learning")}
            >
              Open My Learning
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-white/25 text-[#F7F6F2] hover:bg-white/10"
              onClick={() => setTab("practice")}
            >
              Practise Now
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Filter & Focus Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter resources by skill or topic..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select value={focusTarget} onValueChange={setFocusTarget}>
            <SelectTrigger className="w-full sm:w-[240px]">
              <SelectValue placeholder="Recommendation focus" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                Focus: Priority Gaps &amp; Roadmap
              </SelectItem>
              {skillOptions.map((sk) => (
                <SelectItem key={`skill:${sk}`} value={`skill:${sk}`}>
                  Skill: {sk}
                </SelectItem>
              ))}
              {savedProjects.map((p) => (
                <SelectItem key={`project:${p.id}`} value={`project:${p.id}`}>
                  Project: {p.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--muted-foreground)]">
          {notice}
        </div>
      )}

      {syncMessage && (
        <div className="rounded-xl border border-[#246B50]/35 bg-[#246B50]/10 px-4 py-2.5 text-xs text-[var(--foreground)] flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#246B50] shrink-0" />
            {syncMessage}
          </span>
          <button
            type="button"
            onClick={() => setSyncMessage(null)}
            className="text-[11px] underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-[#D77B58]/50 bg-[#D77B58]/10 px-4 py-3 text-sm text-[#A54F30] dark:text-[#F09D7D] flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Learning Hub Tabs */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as LearningTab)}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="recommended">
            Recommended ({recommendedList.length})
          </TabsTrigger>
          <TabsTrigger value="my_learning">
            My Learning ({myLearningList.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedList.length})
          </TabsTrigger>
          <TabsTrigger value="practice">Practice Studio</TabsTrigger>
        </TabsList>

        <TabsContent value="recommended" className="mt-4">
          {loadingRecs ? (
            <LoadingCardSkeleton rows={4} />
          ) : recommendedList.length === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-5 w-5" />}
              title="Ready for Personalized Recommendations"
              description="Click 'Recommend Learning' to curate study modules mapped to your open skill gaps, roadmap tasks, and active projects."
              action={
                <Button type="button" onClick={handleGenerateRecommendations}>
                  Recommend Learning
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {recommendedList.map((item) => (
                <ResourceCard
                  key={item.id}
                  item={item}
                  taskTitle={
                    item.relatedRoadmapTaskId
                      ? roadmapTaskTitleMap.get(item.relatedRoadmapTaskId)
                      : undefined
                  }
                  projectTitle={
                    item.relatedProjectId
                      ? projectTitleMap.get(item.relatedProjectId)
                      : undefined
                  }
                  notesExpanded={openNotesId === item.id}
                  notesDraft={notesDraft}
                  onNotesDraftChange={setNotesDraft}
                  onToggleNotes={() => openNotesEditor(item)}
                  onSaveNotes={() => saveInlineNotes(item)}
                  onSave={() => handleMarkStatus(item, "saved")}
                  onStart={() => handleMarkStatus(item, "in_progress")}
                  onComplete={() => handleMarkStatus(item, "completed")}
                  onLogMinutes={(mins) => handleLogDuration(item, mins)}
                  onEdit={() => {
                    setEditingResource(item);
                    setDialogOpen(true);
                  }}
                  onRemove={() =>
                    setPendingDeleteResource({ id: item.id, title: item.title })
                  }
                  onPractise={() => openPracticeForSkill(item.skillCovered)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="my_learning" className="mt-4">
          {myLearningList.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-5 w-5" />}
              title="No Saved or Active Resources Yet"
              description="Save a recommendation or click '+ Add Resource' to organize your active learning queue."
              action={
                <Button
                  type="button"
                  onClick={() => {
                    setEditingResource(null);
                    setDialogOpen(true);
                  }}
                >
                  Add Resource
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myLearningList.map((item) => (
                <ResourceCard
                  key={item.id}
                  item={item}
                  taskTitle={
                    item.relatedRoadmapTaskId
                      ? roadmapTaskTitleMap.get(item.relatedRoadmapTaskId)
                      : undefined
                  }
                  projectTitle={
                    item.relatedProjectId
                      ? projectTitleMap.get(item.relatedProjectId)
                      : undefined
                  }
                  notesExpanded={openNotesId === item.id}
                  notesDraft={notesDraft}
                  onNotesDraftChange={setNotesDraft}
                  onToggleNotes={() => openNotesEditor(item)}
                  onSaveNotes={() => saveInlineNotes(item)}
                  onSave={() => handleMarkStatus(item, "saved")}
                  onStart={() => handleMarkStatus(item, "in_progress")}
                  onComplete={() => handleMarkStatus(item, "completed")}
                  onLogMinutes={(mins) => handleLogDuration(item, mins)}
                  onEdit={() => {
                    setEditingResource(item);
                    setDialogOpen(true);
                  }}
                  onRemove={() =>
                    setPendingDeleteResource({ id: item.id, title: item.title })
                  }
                  onPractise={() => openPracticeForSkill(item.skillCovered)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-4">
          {completedList.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="No Completed Learning Activities Yet"
              description="Mark an active resource as Completed to record your study duration, history, and roadmap synchronization."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {completedList.map((item) => (
                <ResourceCard
                  key={item.id}
                  item={item}
                  taskTitle={
                    item.relatedRoadmapTaskId
                      ? roadmapTaskTitleMap.get(item.relatedRoadmapTaskId)
                      : undefined
                  }
                  projectTitle={
                    item.relatedProjectId
                      ? projectTitleMap.get(item.relatedProjectId)
                      : undefined
                  }
                  notesExpanded={openNotesId === item.id}
                  notesDraft={notesDraft}
                  onNotesDraftChange={setNotesDraft}
                  onToggleNotes={() => openNotesEditor(item)}
                  onSaveNotes={() => saveInlineNotes(item)}
                  onSave={() => handleMarkStatus(item, "saved")}
                  onStart={() => handleMarkStatus(item, "in_progress")}
                  onComplete={() => handleMarkStatus(item, "completed")}
                  onLogMinutes={(mins) => handleLogDuration(item, mins)}
                  onEdit={() => {
                    setEditingResource(item);
                    setDialogOpen(true);
                  }}
                  onRemove={() =>
                    setPendingDeleteResource({ id: item.id, title: item.title })
                  }
                  onPractise={() => openPracticeForSkill(item.skillCovered)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="practice" className="mt-4">
          <PracticeStudioTab
            key={practicePrefillSkill || "default-practice"}
            initialSkill={practicePrefillSkill}
            initialProjectId={initialProjectId}
            initialTaskId={initialTaskId}
          />
        </TabsContent>
      </Tabs>

      {dialogOpen && (
        <LearningResourceDialog
          key={editingResource?.id ?? "new-resource"}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          editingResource={editingResource}
          defaultSkill={initialSkill}
          defaultProjectId={initialProjectId}
          defaultTaskId={initialTaskId}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteResource)}
        onOpenChange={(next) => {
          if (!next) setPendingDeleteResource(null);
        }}
        title="Remove learning resource?"
        description={
          pendingDeleteResource
            ? `Remove "${pendingDeleteResource.title}" from your Learning Hub list?`
            : ""
        }
        confirmLabel="Remove Resource"
        onConfirm={() => {
          if (pendingDeleteResource) {
            removeLearningResource(pendingDeleteResource.id);
            setPendingDeleteResource(null);
          }
        }}
      />
        </>
      )}
    </div>
  );
}

interface ResourceCardProps {
  item: LearningResourceItem;
  taskTitle?: string;
  projectTitle?: string;
  notesExpanded: boolean;
  notesDraft: string;
  onNotesDraftChange: (v: string) => void;
  onToggleNotes: () => void;
  onSaveNotes: () => void;
  onSave: () => void;
  onStart: () => void;
  onComplete: () => void;
  onLogMinutes: (mins: number) => void;
  onEdit: () => void;
  onRemove: () => void;
  onPractise: () => void;
}

function ResourceCard({
  item,
  taskTitle,
  projectTitle,
  notesExpanded,
  notesDraft,
  onNotesDraftChange,
  onToggleNotes,
  onSaveNotes,
  onSave,
  onStart,
  onComplete,
  onLogMinutes,
  onEdit,
  onRemove,
  onPractise,
}: ResourceCardProps) {
  const progressPct =
    item.status === "completed"
      ? 100
      : Math.min(
          100,
          Math.round(
            ((item.loggedMinutes || 0) / Math.max(1, item.estimatedMinutes)) *
              100
          )
        );

  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="pb-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant={
                item.status === "completed"
                  ? "success"
                  : item.status === "in_progress"
                    ? "lime"
                    : "outline"
              }
            >
              {item.status === "in_progress"
                ? "In Progress"
                : item.status === "completed"
                  ? "Completed"
                  : item.status === "saved"
                    ? "Saved"
                    : "Recommended"}
            </Badge>
            <Badge variant="outline">{item.format}</Badge>
            <Badge variant="outline" className="capitalize">
              {item.difficulty}
            </Badge>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-[var(--muted-foreground)] tabular-nums shrink-0">
            <Clock className="h-3 w-3" />
            {item.estimatedMinutes} min
          </span>
        </div>

        <div>
          <CardTitle className="font-editorial text-xl leading-snug">
            {item.title}
          </CardTitle>
          <p className="text-xs font-medium text-[#246B50] dark:text-[#7CD3AF] mt-0.5">
            Skill: {item.skillCovered}
          </p>
        </div>

        <CardDescription className="text-xs leading-relaxed">
          {item.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/55 p-2.5 text-xs">
          <span className="font-semibold">Why recommended: </span>
          <span className="text-[var(--muted-foreground)]">
            {item.whyRecommended}
          </span>
        </div>

        {(taskTitle || projectTitle) && (
          <div className="flex flex-wrap gap-1.5">
            {taskTitle && (
              <Link href="/roadmap">
                <Badge variant="outline" className="gap-1">
                  <MapIcon className="h-3 w-3" />
                  {taskTitle}
                </Badge>
              </Link>
            )}
            {projectTitle && (
              <Link href="/projects">
                <Badge variant="outline" className="gap-1">
                  <FolderKanban className="h-3 w-3" />
                  {projectTitle}
                </Badge>
              </Link>
            )}
          </div>
        )}

        {/* Source URL vs Unverified Search Suggestion */}
        {item.urlVerified && item.sourceUrl ? (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#246B50] hover:underline"
          >
            Open Verified Resource
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <p className="text-xs text-[var(--muted-foreground)]">
            <span className="font-medium text-[var(--foreground)]">
              Search topic:
            </span>{" "}
            {item.searchSuggestion || `${item.skillCovered} ${item.title}`}
          </p>
        )}

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-[var(--muted-foreground)]">
            <span>
              Logged: {item.loggedMinutes} / {item.estimatedMinutes} min
            </span>
            {item.completedAt && (
              <span>
                Done {new Date(item.completedAt).toLocaleDateString()}
              </span>
            )}
          </div>
          <Progress value={progressPct} />
        </div>

        {item.personalNotes && !notesExpanded && (
          <p className="text-xs text-[var(--muted-foreground)] italic border-l-2 border-[#246B50]/40 pl-2.5">
            {item.personalNotes}
          </p>
        )}

        {notesExpanded && (
          <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5">
            <Textarea
              value={notesDraft}
              onChange={(e) => onNotesDraftChange(e.target.value)}
              className="min-h-[70px] text-xs"
              placeholder="Write study takeaways or next questions..."
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onToggleNotes}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={onSaveNotes}>
                Save Notes
              </Button>
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
          {item.status === "recommended" && (
            <>
              <Button type="button" size="sm" onClick={onSave}>
                <Bookmark className="h-3.5 w-3.5" />
                Save
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onStart}
              >
                <Play className="h-3.5 w-3.5" />
                Start Learning
              </Button>
            </>
          )}

          {item.status === "saved" && (
            <>
              <Button type="button" size="sm" onClick={onStart}>
                <Play className="h-3.5 w-3.5" />
                Mark In Progress
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onComplete}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Complete
              </Button>
            </>
          )}

          {item.status === "in_progress" && (
            <>
              <Button type="button" size="sm" onClick={onComplete}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Completed
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onLogMinutes(15)}
              >
                +15m
              </Button>
            </>
          )}

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onPractise}
          >
            Practise
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onToggleNotes}
            aria-label={`Notes for ${item.title}`}
            title="Study Notes"
          >
            <StickyNote className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onEdit}
            aria-label={`Edit ${item.title}`}
            title="Edit Resource"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onRemove}
            aria-label={`Remove ${item.title}`}
            title="Remove Resource"
            className="text-[var(--muted-foreground)] hover:text-[#D77B58]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LearningHubPage() {
  return (
    <Suspense fallback={<LoadingCardSkeleton rows={6} />}>
      <LearningHubContent />
    </Suspense>
  );
}
