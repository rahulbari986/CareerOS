"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import type { RoadmapTaskCategory, SkillPriority } from "@/types/career";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { cn } from "@/lib/utils";

interface AddPersonalTaskDialogProps {
  weekNumber: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAddTask: (
    weekNumber: number,
    input: {
      title: string;
      description: string;
      category: RoadmapTaskCategory;
      estimatedMinutes: number;
      priority: SkillPriority;
      relatedSkill?: string;
    }
  ) => void;
}

export function AddPersonalTaskDialog({
  weekNumber,
  open,
  onOpenChange,
  onAddTask,
}: AddPersonalTaskDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<RoadmapTaskCategory>("Practice");
  const [priority, setPriority] = useState<SkillPriority>("medium");
  const [minutes, setMinutes] = useState("45");
  const [relatedSkill, setRelatedSkill] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    minutes?: string;
  }>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: { title?: string; minutes?: string } = {};
    if (!title.trim()) {
      nextErrors.title = "Enter a task title.";
    }

    const numericMinutes = Number.parseInt(minutes, 10);
    if (
      Number.isNaN(numericMinutes) ||
      numericMinutes < 15 ||
      numericMinutes > 240
    ) {
      nextErrors.minutes = "Enter a duration between 15 and 240 minutes.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    onAddTask(weekNumber, {
      title: title.trim(),
      description: description.trim(),
      category,
      estimatedMinutes: numericMinutes,
      priority,
      relatedSkill: relatedSkill.trim() || undefined,
    });

    setTitle("");
    setDescription("");
    setRelatedSkill("");
    setMinutes("45");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-editorial text-2xl">
            Add Personal Task — Week {weekNumber}
          </DialogTitle>
          <DialogDescription>
            Add a custom study block, coding drill, or career milestone to this week.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="space-y-1">
            <label htmlFor="personal-task-title" className="text-xs font-medium">
              Task Title <span className="text-[#A54F30]">*</span>
            </label>
            <Input
              id="personal-task-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Implement rate-limiting middleware drill"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={
                fieldErrors.title ? "personal-task-title-error" : undefined
              }
              className={cn(fieldErrors.title && INVALID_FIELD_CLASS)}
            />
            <FieldError
              id="personal-task-title-error"
              message={fieldErrors.title}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Description / Goal</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does done look like for this task?"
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
                  <SelectItem value="Learning">Learning</SelectItem>
                  <SelectItem value="Practice">Practice</SelectItem>
                  <SelectItem value="Project">Project</SelectItem>
                  <SelectItem value="Assessment">Assessment</SelectItem>
                  <SelectItem value="Career Preparation">
                    Career Prep
                  </SelectItem>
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
              <label htmlFor="personal-task-minutes" className="text-xs font-medium">
                Duration (min)
              </label>
              <Input
                id="personal-task-minutes"
                type="number"
                value={minutes}
                onChange={(e) => {
                  setMinutes(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, minutes: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.minutes)}
                aria-describedby={
                  fieldErrors.minutes ? "personal-task-minutes-error" : undefined
                }
                className={cn(fieldErrors.minutes && INVALID_FIELD_CLASS)}
              />
              <FieldError
                id="personal-task-minutes-error"
                message={fieldErrors.minutes}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">
              Related Skill (optional)
            </label>
            <Input
              value={relatedSkill}
              onChange={(e) => setRelatedSkill(e.target.value)}
              placeholder="e.g., System Design & Cloud Run"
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
              <Plus className="h-4 w-4" />
              Add to Week {weekNumber}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
