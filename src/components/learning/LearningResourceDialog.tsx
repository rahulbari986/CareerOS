"use client";

import React, { useMemo, useState } from "react";
import type {
  LearningFormat,
  LearningResourceItem,
  ProjectDifficulty,
} from "@/types/career";
import { parseSafeHttpUrl } from "@/lib/utils";
import { useCareerOS } from "@/hooks/useCareerOS";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface LearningResourceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingResource?: LearningResourceItem | null;
  defaultSkill?: string;
  defaultProjectId?: string;
  defaultTaskId?: string;
}

const FORMAT_OPTIONS: LearningFormat[] = [
  "Documentation",
  "Video",
  "Course",
  "Tutorial",
  "Practice",
];

const DIFFICULTY_OPTIONS: ProjectDifficulty[] = [
  "beginner",
  "intermediate",
  "advanced",
];

export function LearningResourceDialog({
  open,
  onOpenChange,
  editingResource,
  defaultSkill = "",
  defaultProjectId = "",
  defaultTaskId = "",
}: LearningResourceDialogProps) {
  const {
    state,
    addCustomLearningResource,
    updateLearningResource,
  } = useCareerOS();

  const knownSkills = useMemo(() => {
    const set = new Set<string>();
    for (const s of state.skillGap?.items ?? []) set.add(s.skill);
    for (const s of state.profile.technicalSkills) set.add(s.name);
    for (const s of state.profile.softSkills) set.add(s.name);
    return Array.from(set);
  }, [state.skillGap, state.profile]);

  const roadmapTasks = useMemo(() => {
    return (state.roadmap?.phases ?? [])
      .flatMap((p) => p.weeks.map((w) => ({ week: w.weekNumber, tasks: w.tasks })))
      .flatMap((entry) =>
        entry.tasks.map((t) => ({
          id: t.id,
          label: `W${entry.week}: ${t.title}`,
          completed: t.completed,
        }))
      );
  }, [state.roadmap]);

  const savedProjects = useMemo(
    () => state.projects.filter((p) => p.saved),
    [state.projects]
  );

  const [title, setTitle] = useState(editingResource?.title ?? "");
  const [skillCovered, setSkillCovered] = useState(
    editingResource?.skillCovered ?? defaultSkill ?? knownSkills[0] ?? ""
  );
  const [description, setDescription] = useState(
    editingResource?.description ?? ""
  );
  const [format, setFormat] = useState<LearningFormat>(
    editingResource?.format ?? "Documentation"
  );
  const [difficulty, setDifficulty] = useState<ProjectDifficulty>(
    editingResource?.difficulty ?? "intermediate"
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(editingResource?.estimatedMinutes ?? 45)
  );
  const [loggedMinutes, setLoggedMinutes] = useState(
    String(editingResource?.loggedMinutes ?? 0)
  );
  const [sourceUrl, setSourceUrl] = useState(editingResource?.sourceUrl ?? "");
  const [relatedTaskId, setRelatedTaskId] = useState(
    editingResource?.relatedRoadmapTaskId ?? defaultTaskId ?? "none"
  );
  const [relatedProjectId, setRelatedProjectId] = useState(
    editingResource?.relatedProjectId ?? defaultProjectId ?? "none"
  );
  const [personalNotes, setPersonalNotes] = useState(
    editingResource?.personalNotes ?? ""
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    skillCovered?: string;
    estimatedMinutes?: string;
    loggedMinutes?: string;
    sourceUrl?: string;
  }>({});

  function clearFieldError(
    field: "title" | "skillCovered" | "estimatedMinutes" | "loggedMinutes" | "sourceUrl"
  ) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const nextErrors: typeof fieldErrors = {};
    if (!title.trim()) {
      nextErrors.title = "Enter a resource title.";
    }
    if (!skillCovered.trim()) {
      nextErrors.skillCovered = "Enter the skill covered.";
    }

    const parsedEst = Number.parseInt(estimatedMinutes, 10);
    if (Number.isNaN(parsedEst) || parsedEst < 10 || parsedEst > 600) {
      nextErrors.estimatedMinutes = "Enter 10 to 600 minutes.";
    }

    const parsedLogged = Number.parseInt(loggedMinutes, 10);
    if (
      editingResource &&
      (Number.isNaN(parsedLogged) || parsedLogged < 0 || parsedLogged > 2000)
    ) {
      nextErrors.loggedMinutes = "Enter 0 to 2000 minutes.";
    }

    const urlCheck = parseSafeHttpUrl(sourceUrl);
    if (!urlCheck.valid) {
      nextErrors.sourceUrl =
        urlCheck.error ?? "Enter a valid http:// or https:// URL.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const payload = {
      title: title.trim(),
      skillCovered: skillCovered.trim(),
      description: description.trim(),
      format,
      difficulty,
      estimatedMinutes: parsedEst,
      sourceUrl: urlCheck.normalized,
      relatedRoadmapTaskId: relatedTaskId === "none" ? undefined : relatedTaskId,
      relatedProjectId:
        relatedProjectId === "none" ? undefined : relatedProjectId,
      personalNotes: personalNotes.trim() || undefined,
    };

    const result = editingResource
      ? updateLearningResource(editingResource.id, {
          ...payload,
          loggedMinutes: parsedLogged,
        })
      : addCustomLearningResource(payload);

    if (!result.ok) {
      setError(result.error ?? "Unable to save learning resource.");
      return;
    }

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-editorial text-xl">
            {editingResource ? "Edit Learning Resource" : "Add Learning Resource"}
          </DialogTitle>
          <DialogDescription>
            {editingResource
              ? "Update resource metadata, study duration, notes, or linked milestones."
              : "Save your own documentation link, tutorial, or study module to My Learning."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {error && (
            <div className="rounded-lg border border-[#D77B58]/50 bg-[#D77B58]/10 px-3 py-2 text-xs text-[#A54F30] dark:text-[#F09D7D]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="lr-title" className="text-xs font-medium">
              Resource Title <span aria-hidden="true">*</span>
            </label>
            <Input
              id="lr-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError("title");
              }}
              placeholder="e.g. Docker Multi-Stage Builds Guide"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? "lr-title-err" : undefined}
              className={fieldErrors.title ? INVALID_FIELD_CLASS : undefined}
            />
            <FieldError id="lr-title-err" message={fieldErrors.title} />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lr-skill" className="text-xs font-medium">
              Skill Covered <span aria-hidden="true">*</span>
            </label>
            <Input
              id="lr-skill"
              value={skillCovered}
              onChange={(e) => {
                setSkillCovered(e.target.value);
                clearFieldError("skillCovered");
              }}
              placeholder="e.g. System Design & Cloud Run"
              list="careeros-known-skills"
              aria-invalid={Boolean(fieldErrors.skillCovered)}
              aria-describedby={
                fieldErrors.skillCovered ? "lr-skill-err" : undefined
              }
              className={
                fieldErrors.skillCovered ? INVALID_FIELD_CLASS : undefined
              }
            />
            <FieldError id="lr-skill-err" message={fieldErrors.skillCovered} />
            <datalist id="careeros-known-skills">
              {knownSkills.map((sk) => (
                <option key={sk} value={sk} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Format</label>
              <Select
                value={format}
                onValueChange={(v) => setFormat(v as LearningFormat)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMAT_OPTIONS.map((fmt) => (
                    <SelectItem key={fmt} value={fmt}>
                      {fmt}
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
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <SelectItem key={d} value={d} className="capitalize">
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="lr-est-mins" className="text-xs font-medium">
                Estimated Duration (min)
              </label>
              <Input
                id="lr-est-mins"
                type="number"
                value={estimatedMinutes}
                onChange={(e) => {
                  setEstimatedMinutes(e.target.value);
                  clearFieldError("estimatedMinutes");
                }}
                aria-invalid={Boolean(fieldErrors.estimatedMinutes)}
                aria-describedby={
                  fieldErrors.estimatedMinutes ? "lr-est-err" : undefined
                }
                className={
                  fieldErrors.estimatedMinutes ? INVALID_FIELD_CLASS : undefined
                }
              />
              <FieldError
                id="lr-est-err"
                message={fieldErrors.estimatedMinutes}
              />
            </div>

            {editingResource && (
              <div className="space-y-1.5">
                <label htmlFor="lr-logged-mins" className="text-xs font-medium">
                  Logged Time (min)
                </label>
                <Input
                  id="lr-logged-mins"
                  type="number"
                  value={loggedMinutes}
                  onChange={(e) => {
                    setLoggedMinutes(e.target.value);
                    clearFieldError("loggedMinutes");
                  }}
                  aria-invalid={Boolean(fieldErrors.loggedMinutes)}
                  aria-describedby={
                    fieldErrors.loggedMinutes ? "lr-logged-err" : undefined
                  }
                  className={
                    fieldErrors.loggedMinutes ? INVALID_FIELD_CLASS : undefined
                  }
                />
                <FieldError
                  id="lr-logged-err"
                  message={fieldErrors.loggedMinutes}
                />
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="lr-url" className="text-xs font-medium">
              Source URL (optional, https://)
            </label>
            <Input
              id="lr-url"
              value={sourceUrl}
              onChange={(e) => {
                setSourceUrl(e.target.value);
                clearFieldError("sourceUrl");
              }}
              placeholder="https://nextjs.org/docs/..."
              aria-invalid={Boolean(fieldErrors.sourceUrl)}
              aria-describedby={fieldErrors.sourceUrl ? "lr-url-err" : undefined}
              className={
                fieldErrors.sourceUrl ? INVALID_FIELD_CLASS : undefined
              }
            />
            <FieldError id="lr-url-err" message={fieldErrors.sourceUrl} />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Short Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[70px]"
              placeholder="What core concept or workflow does this resource teach?"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">
                Link to Roadmap Task
              </label>
              <Select
                value={relatedTaskId}
                onValueChange={setRelatedTaskId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Optional task link" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {roadmapTasks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium">Link to Project</label>
              <Select
                value={relatedProjectId}
                onValueChange={setRelatedProjectId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Optional project link" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {savedProjects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Personal Study Notes</label>
            <Textarea
              value={personalNotes}
              onChange={(e) => setPersonalNotes(e.target.value)}
              className="min-h-[80px]"
              placeholder="Key takeaways, commands, or questions to revisit..."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingResource ? "Save Changes" : "Add to My Learning"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
