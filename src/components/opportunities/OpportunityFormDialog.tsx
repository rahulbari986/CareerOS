"use client";

import React, { useState } from "react";
import { Plus, Save } from "lucide-react";
import type { OpportunityCategory, OpportunityItem } from "@/types/career";
import { isValidHttpUrl, isValidIsoDate } from "@/utils/validation";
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

export const OPPORTUNITY_CATEGORIES: {
  value: OpportunityCategory;
  label: string;
}[] = [
  { value: "internship", label: "Internship" },
  { value: "job", label: "Entry-Level Job" },
  { value: "hackathon", label: "Hackathon" },
  { value: "buildathon", label: "Buildathon" },
  { value: "ideathon", label: "Ideathon" },
  { value: "scholarship", label: "Scholarship" },
  { value: "competition", label: "Competition" },
  { value: "workshop", label: "Workshop / Event" },
];

interface OpportunityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialItem?: OpportunityItem | null;
  onSubmit: (
    data: Omit<OpportunityItem, "id" | "source" | "isSampleData" | "createdAt">
  ) => void;
}

export function OpportunityFormDialog({
  open,
  onOpenChange,
  initialItem,
  onSubmit,
}: OpportunityFormDialogProps) {
  const [title, setTitle] = useState(initialItem?.title ?? "");
  const [organization, setOrganization] = useState(
    initialItem?.organization ?? ""
  );
  const [category, setCategory] = useState<OpportunityCategory>(
    initialItem?.category ?? "internship"
  );
  const [description, setDescription] = useState(
    initialItem?.description ?? ""
  );
  const [location, setLocation] = useState(initialItem?.location ?? "Remote");
  const [eligibility, setEligibility] = useState(
    initialItem?.eligibility ?? ""
  );
  const [deadline, setDeadline] = useState(initialItem?.deadline ?? "");
  const [applyUrl, setApplyUrl] = useState(initialItem?.applyUrl ?? "");
  const [tagsDraft, setTagsDraft] = useState(
    initialItem?.tags.join(", ") ?? ""
  );
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    organization?: string;
    applyUrl?: string;
    deadline?: string;
  }>({});

  function clearFieldError(
    field: "title" | "organization" | "applyUrl" | "deadline"
  ) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: typeof fieldErrors = {};

    if (!title.trim()) {
      nextErrors.title = "Enter the role title.";
    }
    if (!organization.trim()) {
      nextErrors.organization = "Organisation name is required.";
    }
    if (applyUrl.trim() && !isValidHttpUrl(applyUrl)) {
      nextErrors.applyUrl = "Enter a valid application URL.";
    }
    if (deadline.trim() && /^\d{4}-\d{2}-\d{2}$/.test(deadline.trim())) {
      if (!isValidIsoDate(deadline)) {
        nextErrors.deadline = "Enter a valid deadline date (YYYY-MM-DD).";
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    onSubmit({
      title: title.trim(),
      organization: organization.trim(),
      category,
      description: description.trim() || undefined,
      location: location.trim() || "Unspecified",
      eligibility: eligibility.trim() || "",
      deadline: deadline.trim() || "Not specified",
      applyUrl: applyUrl.trim(),
      tags: tagsDraft
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-editorial text-2xl">
            {initialItem ? "Edit Opportunity" : "Add Opportunity"}
          </DialogTitle>
          <DialogDescription>
            Manually entered listings are clearly marked as User-Provided and kept separate from Sample listings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} noValidate className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1 sm:col-span-2">
              <label htmlFor="opp-title" className="text-xs font-medium">
                Role / Event Title <span aria-hidden="true">*</span>
              </label>
              <Input
                id="opp-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError("title");
                }}
                placeholder="e.g., Summer Software Engineering Intern"
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "opp-title-err" : undefined}
                className={fieldErrors.title ? INVALID_FIELD_CLASS : undefined}
              />
              <FieldError id="opp-title-err" message={fieldErrors.title} />
            </div>

            <div className="space-y-1">
              <label htmlFor="opp-org" className="text-xs font-medium">
                Organization <span aria-hidden="true">*</span>
              </label>
              <Input
                id="opp-org"
                value={organization}
                onChange={(e) => {
                  setOrganization(e.target.value);
                  clearFieldError("organization");
                }}
                placeholder="e.g., Google, Stripe, University Lab"
                aria-invalid={Boolean(fieldErrors.organization)}
                aria-describedby={
                  fieldErrors.organization ? "opp-org-err" : undefined
                }
                className={
                  fieldErrors.organization ? INVALID_FIELD_CLASS : undefined
                }
              />
              <FieldError
                id="opp-org-err"
                message={fieldErrors.organization}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Opportunity Type</label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as OpportunityCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPPORTUNITY_CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Location</label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Remote, Bengaluru, Hybrid"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="opp-deadline" className="text-xs font-medium">
                Deadline (YYYY-MM-DD)
              </label>
              <Input
                id="opp-deadline"
                type="date"
                value={
                  /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : ""
                }
                onChange={(e) => {
                  setDeadline(e.target.value);
                  clearFieldError("deadline");
                }}
                aria-invalid={Boolean(fieldErrors.deadline)}
                aria-describedby={
                  fieldErrors.deadline ? "opp-deadline-err" : undefined
                }
                className={
                  fieldErrors.deadline ? INVALID_FIELD_CLASS : undefined
                }
              />
              <FieldError id="opp-deadline-err" message={fieldErrors.deadline} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Eligibility Criteria</label>
            <Input
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              placeholder="e.g., 2027 B.Tech CS/IT graduates, TypeScript & API experience"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="opp-url" className="text-xs font-medium">
              Official Application URL
            </label>
            <Input
              id="opp-url"
              value={applyUrl}
              onChange={(e) => {
                setApplyUrl(e.target.value);
                clearFieldError("applyUrl");
              }}
              placeholder="https://careers.example.com/job/123"
              aria-invalid={Boolean(fieldErrors.applyUrl)}
              aria-describedby={
                fieldErrors.applyUrl ? "opp-url-err" : undefined
              }
              className={fieldErrors.applyUrl ? INVALID_FIELD_CLASS : undefined}
            />
            <FieldError id="opp-url-err" message={fieldErrors.applyUrl} />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Key responsibilities, skills tested, or hackathon theme..."
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">
              Tags (comma-separated)
            </label>
            <Input
              value={tagsDraft}
              onChange={(e) => setTagsDraft(e.target.value)}
              placeholder="e.g., Next.js, TypeScript, Gemini API"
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
              {initialItem ? (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Add Opportunity
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
