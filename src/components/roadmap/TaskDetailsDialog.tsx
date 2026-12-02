"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderKanban,
  Pencil,
  Save,
  Trash2,
} from "lucide-react";
import type {
  RoadmapTask,
  RoadmapTaskCategory,
  SkillPriority,
} from "@/types/career";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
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
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { cn } from "@/lib/utils";

interface TaskDetailsDialogProps {
  task: RoadmapTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleComplete: (taskId: string) => void;
  onEditTask: (
    taskId: string,
    updates: Partial<
      Pick<
        RoadmapTask,
        "title" | "description" | "estimatedMinutes" | "priority" | "category"
      >
    >
  ) => void;
  onDeleteTask: (taskId: string) => void;
}

const CATEGORIES: RoadmapTaskCategory[] = [
  "Learning",
  "Practice",
  "Project",
  "Assessment",
  "Career Preparation",
];

export function TaskDetailsDialog({
  task,
  open,
  onOpenChange,
  onToggleComplete,
  onEditTask,
  onDeleteTask,
}: TaskDetailsDialogProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [minutes, setMinutes] = useState("60");
  const [priority, setPriority] = useState<SkillPriority>("medium");
  const [category, setCategory] = useState<RoadmapTaskCategory>("Practice");
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    minutes?: string;
  }>({});
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  if (!task) return null;

  function startEditing() {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description);
    setMinutes(String(task.estimatedMinutes));
    setPriority(task.priority ?? "medium");
    setCategory(task.category ?? "Practice");
    setFieldErrors({});
    setEditing(true);
  }

  function saveEdits(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    const nextErrors: { title?: string; minutes?: string } = {};
    if (!title.trim()) {
      nextErrors.title = "Task title cannot be empty.";
    }
    const parsedMin = Number.parseInt(minutes, 10);
    if (Number.isNaN(parsedMin) || parsedMin < 15 || parsedMin > 240) {
      nextErrors.minutes = "Duration must be between 15 and 240 minutes.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    onEditTask(task.id, {
      title: title.trim(),
      description: description.trim() || task.description,
      estimatedMinutes: parsedMin,
      priority,
      category,
    });
    setEditing(false);
  }

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) setEditing(false);
          onOpenChange(next);
        }}
      >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-1.5 pr-6">
            <Badge variant="outline">{task.category ?? "Practice"}</Badge>
            <Badge
              variant={
                task.priority === "high"
                  ? "terracotta"
                  : task.priority === "low"
                    ? "outline"
                    : "lime"
              }
            >
              {task.priority ?? "medium"} priority
            </Badge>
            {task.completed && <Badge variant="success">Completed</Badge>}
            {task.isPersonal && <Badge variant="default">Personal</Badge>}
          </div>
          <DialogTitle className="font-editorial text-2xl pt-2 leading-snug">
            {editing ? "Edit Task" : task.title}
          </DialogTitle>
          <DialogDescription>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {task.estimatedMinutes} minutes
              {task.relatedSkill ? ` · Skill: ${task.relatedSkill}` : ""}
            </span>
          </DialogDescription>
        </DialogHeader>

        {editing ? (
          <form onSubmit={saveEdits} noValidate className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="edit-task-title" className="text-xs font-medium">
                Title <span className="text-[#A54F30]">*</span>
              </label>
              <Input
                id="edit-task-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, title: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={
                  fieldErrors.title ? "edit-task-title-error" : undefined
                }
                className={cn(fieldErrors.title && INVALID_FIELD_CLASS)}
              />
              <FieldError
                id="edit-task-title-error"
                message={fieldErrors.title}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Description</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium">Category</label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as RoadmapTaskCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium">Priority</label>
                <Select
                  value={priority}
                  onValueChange={(v) => setPriority(v as SkillPriority)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-task-minutes" className="text-xs font-medium">
                  Minutes
                </label>
                <Input
                  id="edit-task-minutes"
                  type="number"
                  value={minutes}
                  onChange={(e) => {
                    setMinutes(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, minutes: undefined }));
                  }}
                  aria-invalid={Boolean(fieldErrors.minutes)}
                  aria-describedby={
                    fieldErrors.minutes ? "edit-task-minutes-error" : undefined
                  }
                  className={cn(fieldErrors.minutes && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="edit-task-minutes-error"
                  message={fieldErrors.minutes}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Task
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-[var(--foreground)] leading-relaxed">
              {task.description}
            </p>

            {(task.exerciseOrResource || task.resourceTitle) && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
                  Exercise / Resource
                </p>
                <p className="text-sm font-medium">{task.resourceTitle}</p>
                {task.exerciseOrResource && (
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {task.exerciseOrResource}
                  </p>
                )}
                {task.resourceUrl && (
                  <a
                    href={task.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#246B50] hover:underline pt-1"
                  >
                    Open Reference <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {task.relatedProjectId && (
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#246B50] hover:underline"
              >
                <FolderKanban className="h-3.5 w-3.5" />
                View linked project in Project Builder
              </Link>
            )}

            {task.completedAt && (
              <p className="text-xs text-[var(--muted-foreground)]">
                Completed on {task.completedAt.slice(0, 10)}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="text-[#A54F30] hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              </div>

              <Button
                type="button"
                variant={task.completed ? "secondary" : "default"}
                onClick={() => {
                  onToggleComplete(task.id);
                  onOpenChange(false);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                {task.completed ? "Undo Completion" : "Mark Complete"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>

    <ConfirmDialog
      open={confirmDeleteOpen}
      onOpenChange={setConfirmDeleteOpen}
      title="Remove roadmap task?"
      description={`Remove "${task.title}" from this roadmap week?`}
      confirmLabel="Remove Task"
      onConfirm={() => {
        onDeleteTask(task.id);
        setConfirmDeleteOpen(false);
        onOpenChange(false);
      }}
    />
    </>
  );
}
