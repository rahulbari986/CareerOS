"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { EducationLevel, SkillEntry, StudentProfile } from "@/types/career";
import { useCareerOS } from "@/hooks/useCareerOS";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FieldError, INVALID_FIELD_CLASS } from "@/components/shared/FieldError";
import { TagEditor } from "./TagEditor";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 1, title: "Education", subtitle: "Degree & academic year" },
  { id: 2, title: "Interests", subtitle: "Subjects & career domains" },
  { id: 3, title: "Skills", subtitle: "Technical & soft proficiency" },
  { id: 4, title: "Experience", subtitle: "Projects & target goal" },
];

const EDUCATION_LEVELS: EducationLevel[] = [
  "High School",
  "Undergraduate",
  "Graduate",
  "Bootcamp / Self-Taught",
];

interface ProfileOnboardingFormProps {
  onGoToDiscovery: () => void;
}

export function ProfileOnboardingForm({
  onGoToDiscovery,
}: ProfileOnboardingFormProps) {
  const { state, updateProfile } = useCareerOS();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<StudentProfile>(state.profile);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    degree?: string;
    branch?: string;
    careerGoal?: string;
    newSkillName?: string;
  }>({});
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // New skill draft
  const [newSkillName, setNewSkillName] = useState("");
  const [newSkillCategory, setNewSkillCategory] = useState<"technical" | "soft">(
    "technical"
  );
  const [newSkillProficiency, setNewSkillProficiency] = useState(60);

  // Experience & project drafts
  const [experienceDraft, setExperienceDraft] = useState("");
  const [projectDraft, setProjectDraft] = useState("");

  function clearFieldError(
    field: "name" | "degree" | "branch" | "careerGoal" | "newSkillName"
  ) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev
    );
  }

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      const next: { name?: string; degree?: string; branch?: string } = {};
      if (!form.name.trim()) {
        next.name = "Enter your full name before continuing.";
      }
      if (!form.degree.trim()) {
        next.degree = "Enter your degree (e.g., B.Tech, B.Sc).";
      }
      if (!form.branch.trim()) {
        next.branch = "Enter your branch or major.";
      }
      if (Object.keys(next).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...next }));
        setError(null);
        return false;
      }
    }
    if (currentStep === 2) {
      if (form.subjects.length === 0 && form.interests.length === 0) {
        setError("Add at least one subject or interest to guide career matching.");
        return false;
      }
    }
    if (currentStep === 3) {
      if (form.technicalSkills.length === 0 && form.softSkills.length === 0) {
        setError("Add at least one technical or soft skill.");
        return false;
      }
    }
    setError(null);
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(4, s + 1));
  }

  function handleSave(andDiscover = false) {
    const next: {
      name?: string;
      degree?: string;
      branch?: string;
      careerGoal?: string;
    } = {};
    if (!form.name.trim()) {
      next.name = "Name is required to save your profile.";
    }
    if (!form.degree.trim()) {
      next.degree = "Degree is required to save your profile.";
    }
    if (!form.branch.trim()) {
      next.branch = "Branch / major is required to save your profile.";
    }
    if (next.name || next.degree || next.branch) {
      setStep(1);
      setFieldErrors((prev) => ({ ...prev, ...next }));
      setError(null);
      return;
    }
    if (!form.careerGoal.trim()) {
      setStep(4);
      setFieldErrors((prev) => ({
        ...prev,
        careerGoal: "Specify a target career goal or choose one in Discovery.",
      }));
      setError(null);
      return;
    }

    setError(null);
    setFieldErrors({});
    updateProfile(form);
    setSavedBanner("Profile saved to local storage and synced with Dashboard.");

    if (andDiscover) {
      onGoToDiscovery();
    }
  }

  function handleAddSkill() {
    const trimmed = newSkillName.trim();
    if (!trimmed) {
      setFieldErrors((prev) => ({
        ...prev,
        newSkillName: "Enter a skill name before adding.",
      }));
      return;
    }

    const entry: SkillEntry = {
      name: trimmed,
      proficiency: newSkillProficiency,
      category: newSkillCategory,
    };

    if (newSkillCategory === "technical") {
      if (
        form.technicalSkills.some(
          (s) => s.name.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        setFieldErrors((prev) => ({
          ...prev,
          newSkillName: `"${trimmed}" is already in your technical skills.`,
        }));
        return;
      }
      setForm({
        ...form,
        technicalSkills: [...form.technicalSkills, entry],
      });
    } else {
      if (
        form.softSkills.some(
          (s) => s.name.toLowerCase() === trimmed.toLowerCase()
        )
      ) {
        setFieldErrors((prev) => ({
          ...prev,
          newSkillName: `"${trimmed}" is already in your soft skills.`,
        }));
        return;
      }
      setForm({
        ...form,
        softSkills: [...form.softSkills, entry],
      });
    }
    setFieldErrors((prev) => ({ ...prev, newSkillName: undefined }));
    setError(null);
    setNewSkillName("");
    setNewSkillProficiency(60);
  }

  function updateSkillLevel(
    category: "technical" | "soft",
    name: string,
    val: number
  ) {
    if (category === "technical") {
      setForm({
        ...form,
        technicalSkills: form.technicalSkills.map((s) =>
          s.name === name ? { ...s, proficiency: val } : s
        ),
      });
    } else {
      setForm({
        ...form,
        softSkills: form.softSkills.map((s) =>
          s.name === name ? { ...s, proficiency: val } : s
        ),
      });
    }
  }

  function removeSkill(category: "technical" | "soft", name: string) {
    if (category === "technical") {
      setForm({
        ...form,
        technicalSkills: form.technicalSkills.filter((s) => s.name !== name),
      });
    } else {
      setForm({
        ...form,
        softSkills: form.softSkills.filter((s) => s.name !== name),
      });
    }
  }

  return (
    <div className="space-y-5">
      {/* Stepper */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {STEPS.map((item) => {
          const isCurrent = step === item.id;
          const isCompleted = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={cn(
                "text-left rounded-xl border p-3 transition-colors cursor-pointer",
                isCurrent
                  ? "border-[#246B50] bg-[#246B50]/10"
                  : isCompleted
                    ? "border-[var(--border)] bg-[var(--surface)]"
                    : "border-[var(--border)] bg-[var(--surface-subtle)]/60 opacity-80"
              )}
            >
              <div className="flex items-center justify-between text-xs font-medium">
                <span
                  className={cn(
                    isCurrent
                      ? "text-[#246B50] dark:text-[#7CD3AF]"
                      : "text-[var(--muted-foreground)]"
                  )}
                >
                  Step 0{item.id}
                </span>
                {isCompleted && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#246B50]" />
                )}
              </div>
              <p className="text-sm font-semibold mt-1">{item.title}</p>
              <p className="text-[11px] text-[var(--muted-foreground)] truncate">
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-[#D77B58]/50 bg-[#D77B58]/10 px-4 py-2.5 text-sm text-[#A54F30] dark:text-[#F09D7D]">
          {error}
        </div>
      )}

      {savedBanner && (
        <div
          role="status"
          className="rounded-lg border border-[#246B50]/40 bg-[#246B50]/10 px-4 py-2.5 text-sm text-[#1D5741] dark:text-[#7CD3AF] flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {savedBanner}
          </span>
          <button
            type="button"
            onClick={() => setSavedBanner(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="font-editorial text-2xl">
            {STEPS[step - 1]?.title}
          </CardTitle>
          <CardDescription>
            {step === 1 &&
              "Tell CareerOS who you are and your current academic stage."}
            {step === 2 &&
              "Capture your favourite subjects, curiosity areas, and target industries."}
            {step === 3 &&
              "Rate your current technical and soft skill proficiency accurately."}
            {step === 4 &&
              "Record hands-on experience, projects, and your current career goal."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="profile-full-name" className="text-sm font-medium">
                  Full Name <span className="text-[#A54F30]">*</span>
                </label>
                <Input
                  id="profile-full-name"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    clearFieldError("name");
                  }}
                  placeholder="e.g., Aarav Mehta"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "profile-full-name-error" : undefined
                  }
                  className={cn(fieldErrors.name && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="profile-full-name-error"
                  message={fieldErrors.name}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium">Education Level</label>
                <Select
                  value={form.educationLevel}
                  onValueChange={(val) =>
                    setForm({ ...form, educationLevel: val as EducationLevel })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select education level" />
                  </SelectTrigger>
                  <SelectContent>
                    {EDUCATION_LEVELS.map((lvl) => (
                      <SelectItem key={lvl} value={lvl}>
                        {lvl}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-academic-year" className="text-sm font-medium">
                  Current Academic Year
                </label>
                <Input
                  id="profile-academic-year"
                  value={form.academicYear}
                  onChange={(e) =>
                    setForm({ ...form, academicYear: e.target.value })
                  }
                  placeholder="e.g., 3rd Year (Semester 6)"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-degree" className="text-sm font-medium">
                  Degree <span className="text-[#A54F30]">*</span>
                </label>
                <Input
                  id="profile-degree"
                  value={form.degree}
                  onChange={(e) => {
                    setForm({ ...form, degree: e.target.value });
                    clearFieldError("degree");
                  }}
                  placeholder="e.g., B.Tech, B.Sc, MCA"
                  aria-invalid={Boolean(fieldErrors.degree)}
                  aria-describedby={
                    fieldErrors.degree ? "profile-degree-error" : undefined
                  }
                  className={cn(fieldErrors.degree && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="profile-degree-error"
                  message={fieldErrors.degree}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="profile-branch" className="text-sm font-medium">
                  Branch / Major <span className="text-[#A54F30]">*</span>
                </label>
                <Input
                  id="profile-branch"
                  value={form.branch}
                  onChange={(e) => {
                    setForm({ ...form, branch: e.target.value });
                    clearFieldError("branch");
                  }}
                  placeholder="e.g., Computer Science & Engineering"
                  aria-invalid={Boolean(fieldErrors.branch)}
                  aria-describedby={
                    fieldErrors.branch ? "profile-branch-error" : undefined
                  }
                  className={cn(fieldErrors.branch && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="profile-branch-error"
                  message={fieldErrors.branch}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <TagEditor
                label="Favourite Subjects"
                placeholder="Add subject (e.g., Distributed Systems)"
                items={form.subjects}
                onChange={(subjects) => setForm({ ...form, subjects })}
              />
              <TagEditor
                label="Personal Interests"
                placeholder="Add interest (e.g., AI Developer Tools)"
                items={form.interests}
                onChange={(interests) => setForm({ ...form, interests })}
              />
              <TagEditor
                label="Preferred Career Domains"
                placeholder="Add domain (e.g., Full-Stack SaaS, Applied ML)"
                items={form.preferredDomains}
                onChange={(preferredDomains) =>
                  setForm({ ...form, preferredDomains })
                }
              />
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              {/* Add new skill */}
              <div className="surface-stone rounded-xl p-4 space-y-3">
                <p className="text-sm font-medium">Add a Skill</p>
                <div className="grid gap-3 sm:grid-cols-12 items-start">
                  <div className="sm:col-span-5 space-y-1">
                    <label
                      htmlFor="profile-new-skill-name"
                      className="text-xs text-[var(--muted-foreground)]"
                    >
                      Skill Name
                    </label>
                    <Input
                      id="profile-new-skill-name"
                      value={newSkillName}
                      onChange={(e) => {
                        setNewSkillName(e.target.value);
                        clearFieldError("newSkillName");
                      }}
                      placeholder="e.g., Docker, Public Speaking"
                      aria-invalid={Boolean(fieldErrors.newSkillName)}
                      aria-describedby={
                        fieldErrors.newSkillName
                          ? "profile-new-skill-error"
                          : undefined
                      }
                      className={cn(
                        fieldErrors.newSkillName && INVALID_FIELD_CLASS
                      )}
                    />
                    <FieldError
                      id="profile-new-skill-error"
                      message={fieldErrors.newSkillName}
                    />
                  </div>
                  <div className="sm:col-span-3 space-y-1">
                    <label className="text-xs text-[var(--muted-foreground)]">
                      Category
                    </label>
                    <Select
                      value={newSkillCategory}
                      onValueChange={(v) =>
                        setNewSkillCategory(v as "technical" | "soft")
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="technical">Technical</SelectItem>
                        <SelectItem value="soft">Soft Skill</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs text-[var(--muted-foreground)]">
                      Level: {newSkillProficiency}%
                    </label>
                    <Slider
                      value={[newSkillProficiency]}
                      max={100}
                      step={5}
                      onValueChange={([v]) =>
                        setNewSkillProficiency(v ?? 60)
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={handleAddSkill}
                    >
                      <Plus className="h-4 w-4" />
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Technical skills */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Technical Skills</h4>
                  <Badge variant="outline">
                    {form.technicalSkills.length} listed
                  </Badge>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {form.technicalSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-lg border border-[var(--border)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                          {skill.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#246B50] dark:text-[#7CD3AF]">
                            {skill.proficiency}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              removeSkill("technical", skill.name)
                            }
                            aria-label={`Remove ${skill.name}`}
                            className="text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <Slider
                        value={[skill.proficiency]}
                        max={100}
                        step={5}
                        onValueChange={([val]) =>
                          updateSkillLevel("technical", skill.name, val ?? 0)
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Soft skills */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold">Soft Skills</h4>
                  <Badge variant="outline">
                    {form.softSkills.length} listed
                  </Badge>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {form.softSkills.map((skill) => (
                    <div
                      key={skill.name}
                      className="rounded-lg border border-[var(--border)] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                          {skill.name}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#246B50] dark:text-[#7CD3AF]">
                            {skill.proficiency}%
                          </span>
                          <button
                            type="button"
                            onClick={() => removeSkill("soft", skill.name)}
                            aria-label={`Remove ${skill.name}`}
                            className="text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <Slider
                        value={[skill.proficiency]}
                        max={100}
                        step={5}
                        onValueChange={([val]) =>
                          updateSkillLevel("soft", skill.name, val ?? 0)
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="profile-career-goal" className="text-sm font-medium">
                  Active Target Career Goal <span className="text-[#A54F30]">*</span>
                </label>
                <Input
                  id="profile-career-goal"
                  value={form.careerGoal}
                  onChange={(e) => {
                    setForm({ ...form, careerGoal: e.target.value });
                    clearFieldError("careerGoal");
                  }}
                  placeholder="e.g., AI Full-Stack Engineer"
                  aria-invalid={Boolean(fieldErrors.careerGoal)}
                  aria-describedby={
                    fieldErrors.careerGoal ? "profile-career-goal-error" : undefined
                  }
                  className={cn(fieldErrors.careerGoal && INVALID_FIELD_CLASS)}
                />
                <FieldError
                  id="profile-career-goal-error"
                  message={fieldErrors.careerGoal}
                />
                <p className="text-xs text-[var(--muted-foreground)]">
                  You can type a custom goal here or pick one from AI Career Discovery.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Experience & Campus Leadership
                </label>
                <div className="flex gap-2">
                  <Textarea
                    value={experienceDraft}
                    onChange={(e) => setExperienceDraft(e.target.value)}
                    placeholder="e.g., Teaching Assistant for Algorithms, or Summer Intern at XYZ"
                    className="min-h-[64px]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const t = experienceDraft.trim();
                      if (!t) return;
                      setForm({ ...form, experience: [...form.experience, t] });
                      setExperienceDraft("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                <ul className="space-y-1.5">
                  {form.experience.map((exp, i) => (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs"
                    >
                      <span>{exp}</span>
                      <button
                        type="button"
                        aria-label={`Remove experience: ${exp}`}
                        onClick={() =>
                          setForm({
                            ...form,
                            experience: form.experience.filter(
                              (_, idx) => idx !== i
                            ),
                          })
                        }
                        className="text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Existing Projects Built
                </label>
                <div className="flex gap-2">
                  <Textarea
                    value={projectDraft}
                    onChange={(e) => setProjectDraft(e.target.value)}
                    placeholder="e.g., StudySync — Next.js collaborative flashcards app"
                    className="min-h-[64px]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const t = projectDraft.trim();
                      if (!t) return;
                      setForm({
                        ...form,
                        projectsSummary: [...form.projectsSummary, t],
                      });
                      setProjectDraft("");
                    }}
                  >
                    Add
                  </Button>
                </div>
                <ul className="space-y-1.5">
                  {form.projectsSummary.map((proj, i) => (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)]/60 px-3 py-2 text-xs"
                    >
                      <span>{proj}</span>
                      <button
                        type="button"
                        aria-label={`Remove project summary: ${proj}`}
                        onClick={() =>
                          setForm({
                            ...form,
                            projectsSummary: form.projectsSummary.filter(
                              (_, idx) => idx !== i
                            ),
                          })
                        }
                        className="text-[var(--muted-foreground)] hover:text-[#D77B58] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1}
            >
              <ArrowLeft className="h-4 w-4" />
              Previous
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleSave(false)}
              >
                <Save className="h-4 w-4" />
                Save Changes
              </Button>

              {step < 4 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" onClick={() => handleSave(true)}>
                  <Sparkles className="h-4 w-4" />
                  Save &amp; Run Career Discovery
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
