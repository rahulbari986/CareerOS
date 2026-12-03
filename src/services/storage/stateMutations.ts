import type {
  ApplicationStatus,
  CareerOSState,
  CareerRoadmap,
  LearningResourceItem,
  ProjectStatus,
  RoadmapTask,
  RoadmapTaskCategory,
  SkillPriority,
  StudentProfile,
} from "@/types/career";
import { recalculateSkillGap } from "@/utils/metrics";

/**
 * Locates the best incomplete roadmap task matching a learning resource by
 * explicit link ID or covered skill name so resource completion syncs progress.
 */
export function findMatchingRoadmapTaskForResource(
  roadmap: CareerRoadmap | null,
  resource: Pick<LearningResourceItem, "relatedRoadmapTaskId" | "skillCovered">
): RoadmapTask | undefined {
  if (!roadmap) return undefined;
  const allTasks = roadmap.phases
    .flatMap((p) => p.weeks)
    .flatMap((w) => w.tasks);

  if (resource.relatedRoadmapTaskId) {
    const exact = allTasks.find(
      (t) => t.id === resource.relatedRoadmapTaskId && !t.completed
    );
    if (exact) return exact;
  }

  const skillLower = resource.skillCovered.toLowerCase();
  return allTasks.find(
    (t) =>
      !t.completed &&
      t.relatedSkill &&
      (t.relatedSkill.toLowerCase() === skillLower ||
        t.relatedSkill.toLowerCase().includes(skillLower) ||
        skillLower.includes(t.relatedSkill.toLowerCase())) &&
      (t.category === "Learning" || !resource.relatedRoadmapTaskId)
  );
}

/**
 * Pure domain state reducer adding a personal or agent-confirmed roadmap task
 * into the requested week without discarding existing roadmap progress.
 */
export function applyPersonalRoadmapTaskToState(
  prev: CareerOSState,
  weekNumber: number,
  input: {
    title: string;
    description: string;
    category: RoadmapTaskCategory;
    estimatedMinutes: number;
    priority: SkillPriority;
    relatedSkill?: string;
  }
): CareerOSState {
  const title = input.title.trim();
  if (!title) return prev;

  const now = new Date().toISOString();
  const newTask: RoadmapTask = {
    id: `personal-${weekNumber}-${Date.now()}`,
    title,
    description:
      input.description.trim() || "Personal learning or practice task.",
    category: input.category,
    estimatedMinutes: Math.max(15, Math.min(240, input.estimatedMinutes)),
    priority: input.priority,
    relatedSkill: input.relatedSkill?.trim() || undefined,
    resourceTitle: "Personal Task",
    exerciseOrResource: input.description.trim() || undefined,
    completed: false,
    isPersonal: true,
  };

  if (!prev.roadmap) {
    return {
      ...prev,
      roadmap: {
        targetCareer: prev.profile.careerGoal || "Target Career",
        startDate: now.slice(0, 10),
        currentWeekNumber: 1,
        weeklyHoursBudget: 9,
        generatedAt: now,
        mode: "demo",
        phases: [
          {
            monthNumber: 1,
            title: "Month 1 — Foundation",
            objective: "Initial priority tasks added with CareerOS AI Agent.",
            weeks: [
              {
                weekNumber: 1,
                milestoneTitle: "Immediate Priorities",
                focusArea: input.relatedSkill?.trim() || "Core Foundations",
                tasks: [newTask],
              },
            ],
          },
        ],
      },
    };
  }

  const allWeeks = prev.roadmap.phases.flatMap((p) => p.weeks);
  const hasRequestedWeek = allWeeks.some((w) => w.weekNumber === weekNumber);
  const currentWk = prev.roadmap.currentWeekNumber;
  const hasCurrentWeek =
    typeof currentWk === "number" &&
    allWeeks.some((w) => w.weekNumber === currentWk);
  const targetWeekNumber = hasRequestedWeek
    ? weekNumber
    : hasCurrentWeek
      ? currentWk
      : (allWeeks[0]?.weekNumber ?? weekNumber);

  return {
    ...prev,
    roadmap: {
      ...prev.roadmap,
      phases: prev.roadmap.phases.map((phase) => ({
        ...phase,
        weeks: phase.weeks.map((week) =>
          week.weekNumber === targetWeekNumber
            ? { ...week, tasks: [...week.tasks, newTask] }
            : week
        ),
      })),
    },
  };
}

/**
 * Pure domain reducer updating or adding a skill proficiency rating (0-100),
 * recalculating skill-gap telemetry, and flagging affected roadmap tasks.
 */
export function applySkillProficiencyToState(
  prev: CareerOSState,
  skillName: string,
  level: number,
  category: "technical" | "soft" = "technical"
): CareerOSState {
  const clamped = Math.max(0, Math.min(100, Math.round(level)));
  const lower = skillName.toLowerCase();
  const existsInTech = prev.profile.technicalSkills.some(
    (s) => s.name.toLowerCase() === lower
  );
  const existsInSoft = prev.profile.softSkills.some(
    (s) => s.name.toLowerCase() === lower
  );

  const updateEntries = (entries: StudentProfile["technicalSkills"]) =>
    entries.map((entry) =>
      entry.name.toLowerCase() === lower
        ? { ...entry, proficiency: clamped }
        : entry
    );

  let nextTech = updateEntries(prev.profile.technicalSkills);
  let nextSoft = updateEntries(prev.profile.softSkills);

  if (!existsInTech && !existsInSoft) {
    const added = { name: skillName, proficiency: clamped, category };
    if (category === "soft") {
      nextSoft = [...nextSoft, added];
    } else {
      nextTech = [...nextTech, added];
    }
  }

  const nextProfile: StudentProfile = {
    ...prev.profile,
    technicalSkills: nextTech,
    softSkills: nextSoft,
    updatedAt: new Date().toISOString(),
  };

  const nextSkillGap = prev.skillGap
    ? recalculateSkillGap({
        ...prev.skillGap,
        isOutdated: true,
        outdatedReason:
          "Skill ratings updated — regenerate AI analysis for refreshed recommendations.",
        items: prev.skillGap.items.map((item) =>
          item.skill.toLowerCase() === lower
            ? { ...item, currentLevel: clamped }
            : item
        ),
      })
    : null;

  const nextRoadmap = prev.roadmap
    ? {
        ...prev.roadmap,
        isOutdated: true,
        outdatedReason: `Skill proficiency changed for "${skillName}" — review affected pending tasks or adapt roadmap.`,
        phases: prev.roadmap.phases.map((phase) => ({
          ...phase,
          weeks: phase.weeks.map((week) => ({
            ...week,
            tasks: week.tasks.map((task) =>
              !task.completed && task.relatedSkill?.toLowerCase() === lower
                ? { ...task, isAffectedBySkillChange: true }
                : task
            ),
          })),
        })),
      }
    : null;

  return {
    ...prev,
    profile: nextProfile,
    skillGap: nextSkillGap,
    roadmap: nextRoadmap,
    recentRecommendations: prev.recentRecommendations.map((r) => ({
      ...r,
      isOutdated: true,
    })),
  };
}

/**
 * Pure domain reducer transitioning a saved portfolio project's status.
 */
export function applyProjectStatusToState(
  prev: CareerOSState,
  projectId: string,
  status: ProjectStatus
): CareerOSState {
  return {
    ...prev,
    projects: prev.projects.map((p) =>
      p.id === projectId ? { ...p, status, saved: true } : p
    ),
  };
}

/**
 * Pure domain reducer creating or updating a tracked opportunity application.
 */
export function applyApplicationStatusToState(
  prev: CareerOSState,
  opportunityId: string,
  status: ApplicationStatus,
  details?: { notes?: string; appliedDate?: string; followUpDate?: string }
): CareerOSState {
  const now = new Date().toISOString();
  const existingIndex = prev.applications.findIndex(
    (a) => a.opportunityId === opportunityId
  );
  const nextApps = [...prev.applications];
  const defaultAppliedDate =
    status === "Applied" ? now.slice(0, 10) : undefined;

  if (existingIndex >= 0) {
    const current = nextApps[existingIndex];
    if (current) {
      nextApps[existingIndex] = {
        opportunityId,
        status,
        appliedDate:
          details?.appliedDate !== undefined
            ? details.appliedDate
            : (current.appliedDate ?? defaultAppliedDate),
        followUpDate:
          details?.followUpDate !== undefined
            ? details.followUpDate
            : current.followUpDate,
        notes: details?.notes !== undefined ? details.notes : current.notes,
        updatedAt: now,
      };
    }
  } else {
    nextApps.push({
      opportunityId,
      status,
      appliedDate: details?.appliedDate ?? defaultAppliedDate,
      followUpDate: details?.followUpDate,
      notes: details?.notes,
      updatedAt: now,
    });
  }
  return {
    ...prev,
    applications: nextApps,
  };
}
