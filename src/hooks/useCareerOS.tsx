"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AIMode,
  AIRecommendation,
  AgentConversation,
  AgentMessage,
  ApplicationStatus,
  CareerAssessment,
  CareerOSState,
  CareerRoadmap,
  DerivedDashboardMetrics,
  LearningFormat,
  LearningResourceItem,
  LearningStatus,
  MockInterviewEvaluation,
  MockInterviewTurn,
  NextBestAction,
  OpportunityFitAnalysis,
  OpportunityItem,
  PortfolioProject,
  PracticeActivityItem,
  PracticeEvaluation,
  ProjectDifficulty,
  ProjectStatus,
  ResumeReviewResult,
  RoadmapTask,
  RoadmapTaskCategory,
  SkillGapAnalysis,
  SkillPriority,
  StudentProfile,
  WeeklyActionPlan,
} from "@/types/career";
import { careerStorageRepo } from "@/services/storage/localStorageRepo";
import { createDemoState } from "@/services/storage/demoData";
import { parseSafeHttpUrl } from "@/lib/utils";
import {
  computeSkillStatus,
  deriveDashboardMetrics,
  deriveNextBestAction,
  deriveNextLearningAction,
  ratingToLevel,
  recalculateSkillGap,
} from "@/utils/metrics";

interface CareerOSContextValue {
  state: CareerOSState;
  metrics: DerivedDashboardMetrics;
  nextBestAction: NextBestAction;
  nextLearningAction: NextBestAction;
  isHydrated: boolean;
  aiMode: AIMode;
  resetCounter: number;
  updateProfile: (profile: StudentProfile) => void;
  setAssessment: (assessment: CareerAssessment) => void;
  selectCareerGoal: (careerTitle: string, careerId?: string) => void;
  setSkillGap: (skillGap: SkillGapAnalysis) => void;
  updateSkillProficiency: (
    skillName: string,
    level: number,
    category?: "technical" | "soft"
  ) => void;
  addSkillToProfileAndGap: (
    skillName: string,
    category: "technical" | "soft",
    rating1To5: number
  ) => void;
  removeSkillFromProfileAndGap: (skillName: string) => void;
  setRoadmap: (roadmap: CareerRoadmap) => void;
  toggleRoadmapTask: (taskId: string) => void;
  addPersonalRoadmapTask: (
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
  editRoadmapTask: (
    taskId: string,
    updates: Partial<
      Pick<
        RoadmapTask,
        "title" | "description" | "estimatedMinutes" | "priority" | "category"
      >
    >
  ) => void;
  deleteRoadmapTask: (taskId: string) => void;
  rescheduleOverdueTasks: (targetWeekNumber?: number) => number;
  setActiveRoadmapWeek: (weekNumber: number) => void;
  adjustWeeklyHoursBudget: (hours: number) => void;
  addGeneratedProjects: (projects: PortfolioProject[]) => void;
  toggleSaveProject: (projectId: string) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  updateProjectDetails: (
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
  deleteProject: (projectId: string) => void;
  addProjectMilestone: (
    projectId: string,
    title: string,
    taskTitles?: string[],
    linkedRoadmapTaskId?: string
  ) => void;
  editProjectMilestoneTitle: (
    projectId: string,
    milestoneId: string,
    title: string
  ) => void;
  toggleProjectMilestoneTask: (
    projectId: string,
    milestoneId: string,
    taskId: string
  ) => void;
  addOpportunity: (
    opp: Omit<OpportunityItem, "id" | "source" | "isSampleData" | "createdAt">
  ) => string;
  editOpportunity: (
    opportunityId: string,
    updates: Partial<Omit<OpportunityItem, "id" | "source" | "isSampleData">>
  ) => void;
  deleteOpportunity: (opportunityId: string) => void;
  saveOpportunityFit: (
    opportunityId: string,
    fit: OpportunityFitAnalysis
  ) => void;
  updateApplicationStatus: (
    opportunityId: string,
    status: ApplicationStatus,
    details?: { notes?: string; appliedDate?: string; followUpDate?: string }
  ) => void;
  appendAgentMessages: (messages: AgentMessage[]) => void;
  clearAgentChat: () => void;
  createAgentConversation: (title?: string) => string;
  selectAgentConversation: (conversationId: string) => void;
  renameAgentConversation: (conversationId: string, title: string) => void;
  deleteAgentConversation: (conversationId: string) => void;
  appendMessageToConversation: (
    conversationId: string,
    messages: AgentMessage[]
  ) => void;
  replaceLastAssistantMessage: (
    conversationId: string,
    replacement: AgentMessage
  ) => void;
  resolveProposedAction: (
    conversationId: string,
    messageId: string,
    actionId: string,
    decision: "approved" | "dismissed"
  ) => void;
  setWeeklyActionPlan: (plan: WeeklyActionPlan | null) => void;
  markWeeklyActionAddedToRoadmap: (
    actionId: string,
    weekNumber: number
  ) => void;
  setResumeReview: (review: ResumeReviewResult | null) => void;
  acceptResumeBullet: (index: number) => void;
  addInterviewTurn: (turn: MockInterviewTurn) => void;
  updateInterviewTurn: (
    turnId: string,
    studentAnswer: string,
    evaluation: MockInterviewEvaluation
  ) => void;
  addGeneratedLearningRecommendations: (items: LearningResourceItem[]) => void;
  addCustomLearningResource: (input: {
    title: string;
    skillCovered: string;
    description: string;
    format: LearningFormat;
    difficulty: ProjectDifficulty;
    estimatedMinutes: number;
    sourceUrl?: string;
    relatedRoadmapTaskId?: string;
    relatedProjectId?: string;
    personalNotes?: string;
  }) => { ok: boolean; id?: string; error?: string };
  updateLearningResource: (
    resourceId: string,
    updates: Partial<
      Pick<
        LearningResourceItem,
        | "title"
        | "skillCovered"
        | "description"
        | "format"
        | "difficulty"
        | "estimatedMinutes"
        | "sourceUrl"
        | "searchSuggestion"
        | "personalNotes"
        | "loggedMinutes"
        | "relatedRoadmapTaskId"
        | "relatedProjectId"
      >
    >
  ) => { ok: boolean; error?: string };
  setLearningResourceStatus: (
    resourceId: string,
    status: LearningStatus,
    loggedMinutesOverride?: number
  ) => { syncedTaskTitle?: string };
  removeLearningResource: (resourceId: string) => void;
  addPracticeActivity: (activity: PracticeActivityItem) => void;
  submitPracticeEvaluation: (
    activityId: string,
    studentAnswer: string,
    evaluation: PracticeEvaluation,
    durationMinutes: number
  ) => void;
  confirmPracticeProficiency: (
    activityId: string,
    skillName: string,
    newProficiency: number
  ) => void;
  addRecommendation: (rec: AIRecommendation) => void;
  resetDemoData: () => Promise<void>;
}

const CareerOSContext = createContext<CareerOSContextValue | null>(null);

function applyPersonalRoadmapTaskToState(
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

function applySkillProficiencyToState(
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

function applyProjectStatusToState(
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

function applyApplicationStatusToState(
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

export function CareerOSProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CareerOSState>(() => createDemoState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [aiMode, setAiMode] = useState<AIMode>("demo");
  const [resetCounter, setResetCounter] = useState(0);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const loaded = await careerStorageRepo.loadState();
      if (!active) return;
      setState(loaded);
      setIsHydrated(true);

      try {
        const res = await fetch("/api/ai/status");
        if (res.ok) {
          const data = (await res.json()) as { mode?: AIMode };
          if (active && (data.mode === "live" || data.mode === "demo")) {
            setAiMode(data.mode);
          }
        }
      } catch {
        // Keep demo mode status if status check fails
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const persistUpdate = useCallback(
    (updater: (prev: CareerOSState) => CareerOSState) => {
      setState((prev) => {
        const next = updater(prev);
        void careerStorageRepo.saveState(next);
        return next;
      });
    },
    []
  );

  const updateProfile = useCallback(
    (profile: StudentProfile) => {
      persistUpdate((prev) => {
        const allSkills = [...profile.technicalSkills, ...profile.softSkills];
        const skillMap = new Map(
          allSkills.map((s) => [s.name.toLowerCase(), s])
        );

        let nextSkillGap = prev.skillGap;
        if (prev.skillGap) {
          const updatedItems = prev.skillGap.items.map((item) => {
            const match = skillMap.get(item.skill.toLowerCase());
            if (!match) return item;
            return {
              ...item,
              currentLevel: match.proficiency,
              status: computeSkillStatus(match.proficiency, item.requiredLevel),
            };
          });

          nextSkillGap = recalculateSkillGap({
            ...prev.skillGap,
            targetCareer: profile.careerGoal || prev.skillGap.targetCareer,
            items: updatedItems,
            isOutdated: true,
            outdatedReason:
              "Profile updated — regenerate analysis to re-evaluate career priorities.",
          });
        }

        return {
          ...prev,
          profile: {
            ...profile,
            updatedAt: new Date().toISOString(),
          },
          skillGap: nextSkillGap,
          recentRecommendations: prev.recentRecommendations.map((r) => ({
            ...r,
            isOutdated: true,
          })),
        };
      });
    },
    [persistUpdate]
  );

  const setAssessment = useCallback(
    (assessment: CareerAssessment) => {
      persistUpdate((prev) => ({
        ...prev,
        assessment,
      }));
    },
    [persistUpdate]
  );

  const selectCareerGoal = useCallback(
    (careerTitle: string, careerId?: string) => {
      persistUpdate((prev) => {
        const goalChanged =
          prev.profile.careerGoal.toLowerCase() !== careerTitle.toLowerCase();

        return {
          ...prev,
          profile: {
            ...prev.profile,
            careerGoal: careerTitle,
            updatedAt: new Date().toISOString(),
          },
          assessment: prev.assessment
            ? {
                ...prev.assessment,
                selectedCareerId: careerId ?? prev.assessment.selectedCareerId,
              }
            : prev.assessment,
          skillGap:
            prev.skillGap && goalChanged
              ? {
                  ...prev.skillGap,
                  isOutdated: true,
                  outdatedReason: `Target career changed to "${careerTitle}" — regenerate Skill Gap Analysis.`,
                }
              : prev.skillGap,
          roadmap:
            prev.roadmap && goalChanged
              ? {
                  ...prev.roadmap,
                  previousGoal: prev.profile.careerGoal,
                  isOutdated: true,
                  outdatedReason: `Target career changed from "${prev.profile.careerGoal}" to "${careerTitle}" — regenerate or adapt your roadmap while keeping completed milestones.`,
                }
              : prev.roadmap,
          recentRecommendations: goalChanged
            ? prev.recentRecommendations.map((r) => ({
                ...r,
                isOutdated: true,
              }))
            : prev.recentRecommendations,
        };
      });
    },
    [persistUpdate]
  );

  const setSkillGap = useCallback(
    (skillGap: SkillGapAnalysis) => {
      persistUpdate((prev) => ({
        ...prev,
        skillGap: recalculateSkillGap({
          ...skillGap,
          isOutdated: false,
          outdatedReason: undefined,
        }),
      }));
    },
    [persistUpdate]
  );

  const updateSkillProficiency = useCallback(
    (
      skillName: string,
      level: number,
      category: "technical" | "soft" = "technical"
    ) => {
      persistUpdate((prev) =>
        applySkillProficiencyToState(prev, skillName, level, category)
      );
    },
    [persistUpdate]
  );

  const addSkillToProfileAndGap = useCallback(
    (skillName: string, category: "technical" | "soft", rating1To5: number) => {
      const trimmed = skillName.trim();
      if (!trimmed) return;
      const clampedRating = Math.max(1, Math.min(5, Math.round(rating1To5)));
      const level = ratingToLevel(clampedRating);

      persistUpdate((prev) => {
        const lower = trimmed.toLowerCase();
        const upsert = (list: StudentProfile["technicalSkills"]) => {
          const exists = list.some((s) => s.name.toLowerCase() === lower);
          if (exists) {
            return list.map((s) =>
              s.name.toLowerCase() === lower ? { ...s, proficiency: level } : s
            );
          }
          return [...list, { name: trimmed, proficiency: level, category }];
        };

        const nextProfile: StudentProfile = {
          ...prev.profile,
          technicalSkills:
            category === "technical"
              ? upsert(prev.profile.technicalSkills)
              : prev.profile.technicalSkills,
          softSkills:
            category === "soft"
              ? upsert(prev.profile.softSkills)
              : prev.profile.softSkills,
          updatedAt: new Date().toISOString(),
        };

        let nextSkillGap = prev.skillGap;
        if (prev.skillGap) {
          const existsInGap = prev.skillGap.items.some(
            (i) => i.skill.toLowerCase() === lower
          );
          const requiredRating = 4;
          const requiredLevel = ratingToLevel(requiredRating);
          const nextItems = existsInGap
            ? prev.skillGap.items.map((i) =>
                i.skill.toLowerCase() === lower
                  ? { ...i, currentLevel: level, category }
                  : i
              )
            : [
                ...prev.skillGap.items,
                {
                  skill: trimmed,
                  category,
                  currentLevel: level,
                  requiredLevel,
                  currentRating: clampedRating,
                  requiredRating,
                  gapScore: Math.max(0, requiredRating - clampedRating),
                  status: computeSkillStatus(level, requiredLevel),
                  priority:
                    requiredRating - clampedRating >= 2
                      ? ("high" as const)
                      : ("medium" as const),
                  reasonForImportance: `Added to track readiness in ${trimmed} for ${prev.profile.careerGoal}.`,
                  recommendedLearningAction: `Practice applying ${trimmed} inside a portfolio project.`,
                  resources: [],
                },
              ];

          nextSkillGap = recalculateSkillGap({
            ...prev.skillGap,
            isOutdated: true,
            outdatedReason: `Added "${trimmed}" — regenerate AI analysis to calibrate target benchmark.`,
            items: nextItems,
          });
        }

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
                    !task.completed &&
                    task.relatedSkill?.toLowerCase() === lower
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
      });
    },
    [persistUpdate]
  );

  const removeSkillFromProfileAndGap = useCallback(
    (skillName: string) => {
      const lower = skillName.toLowerCase();
      persistUpdate((prev) => {
        const nextProfile: StudentProfile = {
          ...prev.profile,
          technicalSkills: prev.profile.technicalSkills.filter(
            (s) => s.name.toLowerCase() !== lower
          ),
          softSkills: prev.profile.softSkills.filter(
            (s) => s.name.toLowerCase() !== lower
          ),
          updatedAt: new Date().toISOString(),
        };

        const nextSkillGap = prev.skillGap
          ? recalculateSkillGap({
              ...prev.skillGap,
              isOutdated: true,
              outdatedReason: `Removed "${skillName}" — regenerate AI analysis for updated priorities.`,
              items: prev.skillGap.items.filter(
                (i) => i.skill.toLowerCase() !== lower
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
                    !task.completed &&
                    task.relatedSkill?.toLowerCase() === lower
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
      });
    },
    [persistUpdate]
  );

  const setRoadmap = useCallback(
    (roadmap: CareerRoadmap) => {
      persistUpdate((prev) => ({
        ...prev,
        roadmap: {
          ...roadmap,
          isOutdated: false,
          outdatedReason: undefined,
        },
      }));
    },
    [persistUpdate]
  );

  const toggleRoadmapTask = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      const today = now.slice(0, 10);

      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;

        let becameCompleted = false;
        let toggledRelatedSkill: string | undefined;
        let delta = 0;

        const nextPhases = prev.roadmap.phases.map((phase) => ({
          ...phase,
          weeks: phase.weeks.map((week) => ({
            ...week,
            tasks: week.tasks.map((task) => {
              if (task.id !== taskId) return task;
              const nextCompleted = !task.completed;
              becameCompleted = nextCompleted;
              toggledRelatedSkill = task.relatedSkill;
              delta = nextCompleted ? 5 : -5;
              return {
                ...task,
                completed: nextCompleted,
                completedAt: nextCompleted ? now : undefined,
              };
            }),
          })),
        }));

        let nextProfile = prev.profile;
        let nextSkillGap = prev.skillGap;

        if (toggledRelatedSkill && delta !== 0) {
          const lowerSkill = toggledRelatedSkill.toLowerCase();
          const bump = (list: StudentProfile["technicalSkills"]) =>
            list.map((s) =>
              s.name.toLowerCase() === lowerSkill
                ? {
                    ...s,
                    proficiency: Math.max(0, Math.min(100, s.proficiency + delta)),
                  }
                : s
            );

          nextProfile = {
            ...prev.profile,
            technicalSkills: bump(prev.profile.technicalSkills),
            softSkills: bump(prev.profile.softSkills),
            updatedAt: now,
          };

          if (prev.skillGap) {
            nextSkillGap = recalculateSkillGap({
              ...prev.skillGap,
              items: prev.skillGap.items.map((item) =>
                item.skill.toLowerCase() === lowerSkill
                  ? {
                      ...item,
                      currentLevel: Math.max(
                        0,
                        Math.min(100, item.currentLevel + delta)
                      ),
                    }
                  : item
              ),
            });
          }
        }

        const streakDays =
          becameCompleted && prev.lastActiveDate !== today
            ? prev.streakDays + 1
            : prev.streakDays;

        return {
          ...prev,
          profile: nextProfile,
          skillGap: nextSkillGap,
          roadmap: {
            ...prev.roadmap,
            phases: nextPhases,
          },
          streakDays: Math.max(1, streakDays),
          lastActiveDate: becameCompleted ? today : prev.lastActiveDate,
        };
      });
    },
    [persistUpdate]
  );

  const addPersonalRoadmapTask = useCallback(
    (
      weekNumber: number,
      input: {
        title: string;
        description: string;
        category: RoadmapTaskCategory;
        estimatedMinutes: number;
        priority: SkillPriority;
        relatedSkill?: string;
      }
    ) => {
      if (!input.title.trim()) return;
      persistUpdate((prev) =>
        applyPersonalRoadmapTaskToState(prev, weekNumber, input)
      );
    },
    [persistUpdate]
  );

  const editRoadmapTask = useCallback(
    (
      taskId: string,
      updates: Partial<
        Pick<
          RoadmapTask,
          "title" | "description" | "estimatedMinutes" | "priority" | "category"
        >
      >
    ) => {
      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;
        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            phases: prev.roadmap.phases.map((phase) => ({
              ...phase,
              weeks: phase.weeks.map((week) => ({
                ...week,
                tasks: week.tasks.map((task) =>
                  task.id === taskId ? { ...task, ...updates } : task
                ),
              })),
            })),
          },
        };
      });
    },
    [persistUpdate]
  );

  const deleteRoadmapTask = useCallback(
    (taskId: string) => {
      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;
        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            phases: prev.roadmap.phases.map((phase) => ({
              ...phase,
              weeks: phase.weeks.map((week) => ({
                ...week,
                tasks: week.tasks.filter((task) => task.id !== taskId),
              })),
            })),
          },
        };
      });
    },
    [persistUpdate]
  );

  const rescheduleOverdueTasks = useCallback(
    (targetWeekNumber?: number): number => {
      let movedCount = 0;
      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;
        const activeWeek = prev.roadmap.currentWeekNumber ?? 1;
        const destinationWeek = Math.max(activeWeek, targetWeekNumber ?? activeWeek);

        const overdueTasks: RoadmapTask[] = [];
        const strippedPhases = prev.roadmap.phases.map((phase) => ({
          ...phase,
          weeks: phase.weeks.map((week) => {
            if (week.weekNumber >= activeWeek) return week;
            const keep: RoadmapTask[] = [];
            for (const task of week.tasks) {
              if (!task.completed) {
                overdueTasks.push({
                  ...task,
                  rescheduledFromWeek:
                    task.rescheduledFromWeek ?? week.weekNumber,
                });
              } else {
                keep.push(task);
              }
            }
            return { ...week, tasks: keep };
          }),
        }));

        if (overdueTasks.length === 0) return prev;
        movedCount = overdueTasks.length;

        const nextPhases = strippedPhases.map((phase) => ({
          ...phase,
          weeks: phase.weeks.map((week) => {
            if (week.weekNumber !== destinationWeek) return week;
            const existingIds = new Set(week.tasks.map((t) => t.id));
            const uniqueIncoming = overdueTasks.filter(
              (t) => !existingIds.has(t.id)
            );
            return {
              ...week,
              tasks: [...week.tasks, ...uniqueIncoming],
            };
          }),
        }));

        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            phases: nextPhases,
          },
        };
      });
      return movedCount;
    },
    [persistUpdate]
  );

  const setActiveRoadmapWeek = useCallback(
    (weekNumber: number) => {
      const clamped = Math.max(1, Math.min(13, weekNumber));
      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;
        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            currentWeekNumber: clamped,
          },
        };
      });
    },
    [persistUpdate]
  );

  const adjustWeeklyHoursBudget = useCallback(
    (hours: number) => {
      const clamped = Math.max(4, Math.min(35, Math.round(hours)));
      persistUpdate((prev) => {
        if (!prev.roadmap) return prev;
        return {
          ...prev,
          roadmap: {
            ...prev.roadmap,
            weeklyHoursBudget: clamped,
          },
        };
      });
    },
    [persistUpdate]
  );

  const addGeneratedProjects = useCallback(
    (newProjects: PortfolioProject[]) => {
      persistUpdate((prev) => {
        const saved = prev.projects.filter((p) => p.saved);
        const savedIds = new Set(saved.map((p) => p.id));
        const filteredIncoming = newProjects.filter((p) => !savedIds.has(p.id));
        return {
          ...prev,
          projects: [...saved, ...filteredIncoming],
        };
      });
    },
    [persistUpdate]
  );

  const toggleSaveProject = useCallback(
    (projectId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, saved: !p.saved } : p
        ),
      }));
    },
    [persistUpdate]
  );

  const updateProjectStatus = useCallback(
    (projectId: string, status: ProjectStatus) => {
      persistUpdate((prev) =>
        applyProjectStatusToState(prev, projectId, status)
      );
    },
    [persistUpdate]
  );

  const updateProjectDetails = useCallback(
    (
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
    ) => {
      persistUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, ...updates } : p
        ),
      }));
    },
    [persistUpdate]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
      }));
    },
    [persistUpdate]
  );

  const addProjectMilestone = useCallback(
    (
      projectId: string,
      title: string,
      taskTitles: string[] = [],
      linkedRoadmapTaskId?: string
    ) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const stamp = Date.now();
      const tasks =
        taskTitles.length > 0
          ? taskTitles
              .map((t) => t.trim())
              .filter(Boolean)
              .map((t, idx) => ({
                id: `pmt-${stamp}-${idx + 1}`,
                title: t,
                completed: false,
              }))
          : [
              {
                id: `pmt-${stamp}-1`,
                title: `Complete ${trimmed}`,
                completed: false,
              },
            ];

      persistUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                saved: true,
                milestones: [
                  ...(p.milestones ?? []),
                  {
                    id: `pm-${stamp}`,
                    title: trimmed,
                    completed: false,
                    linkedRoadmapTaskId,
                    tasks,
                  },
                ],
              }
            : p
        ),
      }));
    },
    [persistUpdate]
  );

  const editProjectMilestoneTitle = useCallback(
    (projectId: string, milestoneId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      persistUpdate((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                milestones: (p.milestones ?? []).map((m) =>
                  m.id === milestoneId ? { ...m, title: trimmed } : m
                ),
              }
            : p
        ),
      }));
    },
    [persistUpdate]
  );

  const toggleProjectMilestoneTask = useCallback(
    (projectId: string, milestoneId: string, taskId: string) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => {
        let linkedRoadmapTaskIdToComplete: string | undefined;

        const nextProjects = prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          const nextMilestones = (p.milestones ?? []).map((m) => {
            if (m.id !== milestoneId) return m;
            const nextTasks = m.tasks.map((t) =>
              t.id === taskId ? { ...t, completed: !t.completed } : t
            );
            const allDone =
              nextTasks.length > 0 && nextTasks.every((t) => t.completed);
            if (allDone && !m.completed && m.linkedRoadmapTaskId) {
              linkedRoadmapTaskIdToComplete = m.linkedRoadmapTaskId;
            }
            return {
              ...m,
              tasks: nextTasks,
              completed: allDone,
            };
          });
          return {
            ...p,
            saved: true,
            milestones: nextMilestones,
          };
        });

        let nextRoadmap = prev.roadmap;
        if (linkedRoadmapTaskIdToComplete && prev.roadmap) {
          nextRoadmap = {
            ...prev.roadmap,
            phases: prev.roadmap.phases.map((phase) => ({
              ...phase,
              weeks: phase.weeks.map((week) => ({
                ...week,
                tasks: week.tasks.map((task) =>
                  task.id === linkedRoadmapTaskIdToComplete && !task.completed
                    ? { ...task, completed: true, completedAt: now }
                    : task
                ),
              })),
            })),
          };
        }

        return {
          ...prev,
          projects: nextProjects,
          roadmap: nextRoadmap,
        };
      });
    },
    [persistUpdate]
  );

  const addOpportunity = useCallback(
    (
      opp: Omit<OpportunityItem, "id" | "source" | "isSampleData" | "createdAt">
    ): string => {
      const id = `user-opp-${Date.now()}`;
      const newOpp: OpportunityItem = {
        ...opp,
        id,
        source: "user",
        isSampleData: false,
        createdAt: new Date().toISOString(),
      };
      persistUpdate((prev) => ({
        ...prev,
        opportunities: [newOpp, ...prev.opportunities],
      }));
      return id;
    },
    [persistUpdate]
  );

  const editOpportunity = useCallback(
    (
      opportunityId: string,
      updates: Partial<Omit<OpportunityItem, "id" | "source" | "isSampleData">>
    ) => {
      persistUpdate((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId ? { ...o, ...updates } : o
        ),
      }));
    },
    [persistUpdate]
  );

  const deleteOpportunity = useCallback(
    (opportunityId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        opportunities: prev.opportunities.filter((o) => o.id !== opportunityId),
        applications: prev.applications.filter(
          (a) => a.opportunityId !== opportunityId
        ),
      }));
    },
    [persistUpdate]
  );

  const saveOpportunityFit = useCallback(
    (opportunityId: string, fit: OpportunityFitAnalysis) => {
      persistUpdate((prev) => ({
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId ? { ...o, fitAnalysis: fit } : o
        ),
      }));
    },
    [persistUpdate]
  );

  const updateApplicationStatus = useCallback(
    (
      opportunityId: string,
      status: ApplicationStatus,
      details?: { notes?: string; appliedDate?: string; followUpDate?: string }
    ) => {
      persistUpdate((prev) =>
        applyApplicationStatusToState(prev, opportunityId, status, details)
      );
    },
    [persistUpdate]
  );

  const appendAgentMessages = useCallback(
    (messages: AgentMessage[]) => {
      persistUpdate((prev) => ({
        ...prev,
        agentMessages: [...prev.agentMessages, ...messages],
      }));
    },
    [persistUpdate]
  );

  const clearAgentChat = useCallback(() => {
    persistUpdate((prev) => ({
      ...prev,
      agentMessages: [],
    }));
  }, [persistUpdate]);

  const createAgentConversation = useCallback(
    (title = "New Career Session"): string => {
      const id = `conv-${Date.now()}`;
      const now = new Date().toISOString();
      const conv: AgentConversation = {
        id,
        title: title.trim() || "New Career Session",
        createdAt: now,
        updatedAt: now,
        messages: [],
      };
      persistUpdate((prev) => ({
        ...prev,
        agentConversations: [conv, ...(prev.agentConversations ?? [])],
        activeConversationId: id,
      }));
      return id;
    },
    [persistUpdate]
  );

  const selectAgentConversation = useCallback(
    (conversationId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        activeConversationId: conversationId,
      }));
    },
    [persistUpdate]
  );

  const renameAgentConversation = useCallback(
    (conversationId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      persistUpdate((prev) => ({
        ...prev,
        agentConversations: (prev.agentConversations ?? []).map((c) =>
          c.id === conversationId
            ? { ...c, title: trimmed, updatedAt: new Date().toISOString() }
            : c
        ),
      }));
    },
    [persistUpdate]
  );

  const deleteAgentConversation = useCallback(
    (conversationId: string) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => {
        const remaining = (prev.agentConversations ?? []).filter(
          (c) => c.id !== conversationId
        );
        if (remaining.length === 0) {
          const fresh: AgentConversation = {
            id: `conv-${Date.now()}`,
            title: "New Career Session",
            createdAt: now,
            updatedAt: now,
            messages: [],
          };
          return {
            ...prev,
            agentConversations: [fresh],
            activeConversationId: fresh.id,
          };
        }
        const nextActive =
          prev.activeConversationId === conversationId
            ? remaining[0]?.id
            : prev.activeConversationId;
        return {
          ...prev,
          agentConversations: remaining,
          activeConversationId: nextActive,
        };
      });
    },
    [persistUpdate]
  );

  const appendMessageToConversation = useCallback(
    (conversationId: string, messages: AgentMessage[]) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => {
        const list = prev.agentConversations ?? [];
        const updatedList = list.map((c) => {
          if (c.id !== conversationId) return c;
          const combined = [...c.messages, ...messages].slice(-40);
          return {
            ...c,
            updatedAt: now,
            messages: combined,
          };
        });
        return {
          ...prev,
          agentMessages: [...prev.agentMessages, ...messages].slice(-40),
          agentConversations: updatedList,
        };
      });
    },
    [persistUpdate]
  );

  const replaceLastAssistantMessage = useCallback(
    (conversationId: string, replacement: AgentMessage) => {
      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        agentConversations: (prev.agentConversations ?? []).map((c) => {
          if (c.id !== conversationId) return c;
          const msgs = [...c.messages];
          for (let i = msgs.length - 1; i >= 0; i--) {
            if (msgs[i]?.role === "assistant") {
              msgs[i] = replacement;
              break;
            }
          }
          return { ...c, updatedAt: now, messages: msgs };
        }),
      }));
    },
    [persistUpdate]
  );

  const resolveProposedAction = useCallback(
    (
      conversationId: string,
      messageId: string,
      actionId: string,
      decision: "approved" | "dismissed"
    ) => {
      persistUpdate((prev) => {
        const conv = (prev.agentConversations ?? []).find(
          (c) => c.id === conversationId
        );
        const msg = conv?.messages.find((m) => m.id === messageId);
        const targetAction = msg?.proposedActions?.find(
          (pa) => pa.id === actionId && pa.status === "pending"
        );

        let nextState: CareerOSState = {
          ...prev,
          agentConversations: (prev.agentConversations ?? []).map((c) => {
            if (c.id !== conversationId) return c;
            return {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== messageId) return m;
                return {
                  ...m,
                  proposedActions: (m.proposedActions ?? []).map((pa) =>
                    pa.id === actionId && pa.status === "pending"
                      ? { ...pa, status: decision }
                      : pa
                  ),
                };
              }),
            };
          }),
        };

        if (decision === "approved" && targetAction) {
          const payload = targetAction.payload ?? {};
          if (targetAction.type === "add_roadmap_task") {
            const title =
              payload.taskTitle?.trim() || targetAction.title.trim();
            if (title) {
              nextState = applyPersonalRoadmapTaskToState(
                nextState,
                payload.weekNumber ?? nextState.roadmap?.currentWeekNumber ?? 1,
                {
                  title,
                  description:
                    payload.taskDescription?.trim() ||
                    targetAction.summary ||
                    "Added via Career Agent.",
                  category: "Practice",
                  estimatedMinutes: payload.estimatedMinutes ?? 45,
                  priority: "high",
                  relatedSkill: payload.relatedSkill,
                }
              );
            }
          } else if (
            targetAction.type === "update_project_status" &&
            payload.projectId &&
            payload.projectStatus
          ) {
            nextState = applyProjectStatusToState(
              nextState,
              payload.projectId,
              payload.projectStatus
            );
          } else if (
            targetAction.type === "update_skill_proficiency" &&
            payload.skillName &&
            payload.skillLevel !== undefined
          ) {
            nextState = applySkillProficiencyToState(
              nextState,
              payload.skillName,
              payload.skillLevel
            );
          } else if (
            targetAction.type === "update_application_status" &&
            payload.opportunityId &&
            payload.applicationStatus
          ) {
            nextState = applyApplicationStatusToState(
              nextState,
              payload.opportunityId,
              payload.applicationStatus
            );
          }
        }

        return nextState;
      });
    },
    [persistUpdate]
  );

  const setWeeklyActionPlan = useCallback(
    (plan: WeeklyActionPlan | null) => {
      persistUpdate((prev) => ({
        ...prev,
        weeklyActionPlan: plan,
      }));
    },
    [persistUpdate]
  );

  const markWeeklyActionAddedToRoadmap = useCallback(
    (actionId: string, weekNumber: number) => {
      persistUpdate((prev) => {
        const target = prev.weeklyActionPlan?.actions.find(
          (a) => a.id === actionId
        );
        if (!target || target.addedToRoadmap) return prev;

        const withTask = applyPersonalRoadmapTaskToState(prev, weekNumber, {
          title: target.title,
          description: `${target.description} (Outcome: ${target.expectedOutcome})`,
          category: "Practice",
          estimatedMinutes: target.estimatedMinutes,
          priority: target.priority,
          relatedSkill: target.relatedSkillOrProject,
        });

        return {
          ...withTask,
          weeklyActionPlan: withTask.weeklyActionPlan
            ? {
                ...withTask.weeklyActionPlan,
                actions: withTask.weeklyActionPlan.actions.map((a) =>
                  a.id === actionId ? { ...a, addedToRoadmap: true } : a
                ),
              }
            : null,
        };
      });
    },
    [persistUpdate]
  );

  const setResumeReview = useCallback(
    (review: ResumeReviewResult | null) => {
      persistUpdate((prev) => ({
        ...prev,
        resumeReview: review,
      }));
    },
    [persistUpdate]
  );

  const acceptResumeBullet = useCallback(
    (index: number) => {
      persistUpdate((prev) => {
        if (!prev.resumeReview) return prev;
        const bullet = prev.resumeReview.improvedBullets[index];
        if (!bullet || bullet.accepted) return prev;

        const alreadyListed = prev.profile.projectsSummary.some(
          (p) => p.toLowerCase() === bullet.improved.toLowerCase()
        );

        return {
          ...prev,
          profile: {
            ...prev.profile,
            projectsSummary: alreadyListed
              ? prev.profile.projectsSummary
              : [...prev.profile.projectsSummary, bullet.improved],
            updatedAt: new Date().toISOString(),
          },
          resumeReview: {
            ...prev.resumeReview,
            improvedBullets: prev.resumeReview.improvedBullets.map((b, i) =>
              i === index ? { ...b, accepted: true } : b
            ),
          },
        };
      });
    },
    [persistUpdate]
  );

  const addInterviewTurn = useCallback(
    (turn: MockInterviewTurn) => {
      persistUpdate((prev) => ({
        ...prev,
        interviewHistory: [turn, ...(prev.interviewHistory ?? [])].slice(0, 20),
      }));
    },
    [persistUpdate]
  );

  const updateInterviewTurn = useCallback(
    (
      turnId: string,
      studentAnswer: string,
      evaluation: MockInterviewEvaluation
    ) => {
      persistUpdate((prev) => ({
        ...prev,
        interviewHistory: (prev.interviewHistory ?? []).map((t) =>
          t.id === turnId ? { ...t, studentAnswer, evaluation } : t
        ),
      }));
    },
    [persistUpdate]
  );

  const addRecommendation = useCallback(
    (rec: AIRecommendation) => {
      const entry: AIRecommendation = {
        ...rec,
        createdAt: rec.createdAt || new Date().toISOString(),
      };
      persistUpdate((prev) => ({
        ...prev,
        recentRecommendations: [
          entry,
          ...prev.recentRecommendations.filter((r) => r.id !== entry.id),
        ].slice(0, 6),
      }));
    },
    [persistUpdate]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await careerStorageRepo.resetToDemo();
    setState(fresh);
    setResetCounter((c) => c + 1);
  }, []);

  const metrics = useMemo(() => deriveDashboardMetrics(state), [state]);
  const nextBestAction = useMemo(() => deriveNextBestAction(state), [state]);
  const nextLearningAction = useMemo(
    () => deriveNextLearningAction(state),
    [state]
  );

  const addGeneratedLearningRecommendations = useCallback(
    (items: LearningResourceItem[]) => {
      if (items.length === 0) return;
      persistUpdate((prev) => {
        const existing = prev.learningResources ?? [];
        const keepActiveOrDone = existing.filter(
          (r) => r.status !== "recommended"
        );
        const existingTitles = new Set(
          keepActiveOrDone.map((r) => r.title.toLowerCase())
        );
        const freshRecs = items.filter(
          (r) => !existingTitles.has(r.title.toLowerCase())
        );
        return {
          ...prev,
          learningResources: [...freshRecs, ...keepActiveOrDone],
        };
      });
    },
    [persistUpdate]
  );

  const addCustomLearningResource = useCallback(
    (input: {
      title: string;
      skillCovered: string;
      description: string;
      format: LearningFormat;
      difficulty: ProjectDifficulty;
      estimatedMinutes: number;
      sourceUrl?: string;
      relatedRoadmapTaskId?: string;
      relatedProjectId?: string;
      personalNotes?: string;
    }): { ok: boolean; id?: string; error?: string } => {
      const title = input.title.trim();
      const skillCovered = input.skillCovered.trim();
      if (!title || !skillCovered) {
        return { ok: false, error: "Title and skill covered are required." };
      }

      const urlResult = parseSafeHttpUrl(input.sourceUrl);
      if (!urlResult.valid) {
        return { ok: false, error: urlResult.error };
      }

      const now = new Date().toISOString();
      const id = `lr-user-${Date.now()}`;
      const newItem: LearningResourceItem = {
        id,
        title,
        skillCovered,
        description:
          input.description.trim() ||
          `Self-added ${input.format.toLowerCase()} resource for ${skillCovered}.`,
        format: input.format,
        difficulty: input.difficulty,
        estimatedMinutes: Math.max(
          10,
          Math.min(600, Math.round(input.estimatedMinutes || 30))
        ),
        whyRecommended: `Added personally to advance ${skillCovered}.`,
        sourceUrl: urlResult.normalized,
        searchSuggestion: `${skillCovered} ${title}`,
        urlVerified: Boolean(urlResult.normalized),
        source: "user",
        status: "saved",
        personalNotes: input.personalNotes?.trim() || undefined,
        loggedMinutes: 0,
        relatedRoadmapTaskId: input.relatedRoadmapTaskId || undefined,
        relatedProjectId: input.relatedProjectId || undefined,
        mode: "demo",
        createdAt: now,
        updatedAt: now,
      };

      persistUpdate((prev) => ({
        ...prev,
        learningResources: [newItem, ...(prev.learningResources ?? [])],
      }));

      return { ok: true, id };
    },
    [persistUpdate]
  );

  const updateLearningResource = useCallback(
    (
      resourceId: string,
      updates: Partial<
        Pick<
          LearningResourceItem,
          | "title"
          | "skillCovered"
          | "description"
          | "format"
          | "difficulty"
          | "estimatedMinutes"
          | "sourceUrl"
          | "searchSuggestion"
          | "personalNotes"
          | "loggedMinutes"
          | "relatedRoadmapTaskId"
          | "relatedProjectId"
        >
      >
    ): { ok: boolean; error?: string } => {
      let normalizedUrl = updates.sourceUrl;
      let urlVerifiedOverride: boolean | undefined;

      if (updates.sourceUrl !== undefined) {
        const urlCheck = parseSafeHttpUrl(updates.sourceUrl);
        if (!urlCheck.valid) {
          return { ok: false, error: urlCheck.error };
        }
        normalizedUrl = urlCheck.normalized;
        urlVerifiedOverride = Boolean(urlCheck.normalized);
      }

      const now = new Date().toISOString();
      persistUpdate((prev) => ({
        ...prev,
        learningResources: (prev.learningResources ?? []).map((r) => {
          if (r.id !== resourceId) return r;
          return {
            ...r,
            ...updates,
            sourceUrl:
              updates.sourceUrl !== undefined ? normalizedUrl : r.sourceUrl,
            urlVerified:
              urlVerifiedOverride !== undefined
                ? urlVerifiedOverride
                : r.urlVerified,
            estimatedMinutes:
              updates.estimatedMinutes !== undefined
                ? Math.max(
                    10,
                    Math.min(600, Math.round(updates.estimatedMinutes))
                  )
                : r.estimatedMinutes,
            loggedMinutes:
              updates.loggedMinutes !== undefined
                ? Math.max(0, Math.min(2000, Math.round(updates.loggedMinutes)))
                : r.loggedMinutes,
            updatedAt: now,
          };
        }),
      }));

      return { ok: true };
    },
    [persistUpdate]
  );

  const setLearningResourceStatus = useCallback(
    (
      resourceId: string,
      status: LearningStatus,
      loggedMinutesOverride?: number
    ): { syncedTaskTitle?: string } => {
      const target = (state.learningResources ?? []).find(
        (r) => r.id === resourceId
      );
      let syncedTaskTitle: string | undefined;

      if (status === "completed" && target && state.roadmap) {
        const allTasks = state.roadmap.phases
          .flatMap((p) => p.weeks)
          .flatMap((w) => w.tasks);
        const exact = target.relatedRoadmapTaskId
          ? allTasks.find(
              (t) => t.id === target.relatedRoadmapTaskId && !t.completed
            )
          : undefined;
        const skillLower = target.skillCovered.toLowerCase();
        const skillMatch =
          exact ??
          allTasks.find(
            (t) =>
              !t.completed &&
              t.relatedSkill &&
              (t.relatedSkill.toLowerCase() === skillLower ||
                t.relatedSkill.toLowerCase().includes(skillLower) ||
                skillLower.includes(t.relatedSkill.toLowerCase())) &&
              (t.category === "Learning" || !target.relatedRoadmapTaskId)
          );
        if (skillMatch) {
          syncedTaskTitle = skillMatch.title;
        }
      }

      const now = new Date().toISOString();
      const today = now.slice(0, 10);

      persistUpdate((prev) => {
        const current = (prev.learningResources ?? []).find(
          (r) => r.id === resourceId
        );
        if (!current) return prev;

        const nextLogged =
          loggedMinutesOverride !== undefined
            ? Math.max(0, Math.round(loggedMinutesOverride))
            : status === "completed"
              ? Math.max(current.loggedMinutes || 0, current.estimatedMinutes)
              : current.loggedMinutes || 0;

        const updatedResources = (prev.learningResources ?? []).map((r) =>
          r.id === resourceId
            ? {
                ...r,
                status,
                loggedMinutes: nextLogged,
                updatedAt: now,
                completedAt: status === "completed" ? now : undefined,
              }
            : r
        );

        let nextRoadmap = prev.roadmap;
        if (status === "completed" && prev.roadmap) {
          const allTasks = prev.roadmap.phases
            .flatMap((p) => p.weeks)
            .flatMap((w) => w.tasks);
          const exact = current.relatedRoadmapTaskId
            ? allTasks.find(
                (t) => t.id === current.relatedRoadmapTaskId && !t.completed
              )
            : undefined;
          const skillLower = current.skillCovered.toLowerCase();
          const skillMatch =
            exact ??
            allTasks.find(
              (t) =>
                !t.completed &&
                t.relatedSkill &&
                (t.relatedSkill.toLowerCase() === skillLower ||
                  t.relatedSkill.toLowerCase().includes(skillLower) ||
                  skillLower.includes(t.relatedSkill.toLowerCase())) &&
                (t.category === "Learning" || !current.relatedRoadmapTaskId)
            );

          if (skillMatch) {
            nextRoadmap = {
              ...prev.roadmap,
              phases: prev.roadmap.phases.map((phase) => ({
                ...phase,
                weeks: phase.weeks.map((week) => ({
                  ...week,
                  tasks: week.tasks.map((task) =>
                    task.id === skillMatch.id
                      ? { ...task, completed: true, completedAt: now }
                      : task
                  ),
                })),
              })),
            };
          }
        }

        const nextStreak =
          status === "completed" && prev.lastActiveDate !== today
            ? prev.streakDays + 1
            : prev.streakDays;

        return {
          ...prev,
          learningResources: updatedResources,
          roadmap: nextRoadmap,
          streakDays: Math.max(1, nextStreak),
          lastActiveDate: status === "completed" ? today : prev.lastActiveDate,
        };
      });

      return { syncedTaskTitle };
    },
    [state.learningResources, state.roadmap, persistUpdate]
  );

  const removeLearningResource = useCallback(
    (resourceId: string) => {
      persistUpdate((prev) => ({
        ...prev,
        learningResources: (prev.learningResources ?? []).filter(
          (r) => r.id !== resourceId
        ),
      }));
    },
    [persistUpdate]
  );

  const addPracticeActivity = useCallback(
    (activity: PracticeActivityItem) => {
      persistUpdate((prev) => ({
        ...prev,
        practiceActivities: [activity, ...(prev.practiceActivities ?? [])].slice(
          0,
          30
        ),
      }));
    },
    [persistUpdate]
  );

  const submitPracticeEvaluation = useCallback(
    (
      activityId: string,
      studentAnswer: string,
      evaluation: PracticeEvaluation,
      durationMinutes: number
    ) => {
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      persistUpdate((prev) => ({
        ...prev,
        practiceActivities: (prev.practiceActivities ?? []).map((act) =>
          act.id === activityId
            ? {
                ...act,
                studentAnswer,
                evaluation,
                durationMinutes: Math.max(5, Math.round(durationMinutes)),
                completed: true,
                completedAt: now,
              }
            : act
        ),
        streakDays:
          prev.lastActiveDate !== today
            ? prev.streakDays + 1
            : Math.max(1, prev.streakDays),
        lastActiveDate: today,
      }));
    },
    [persistUpdate]
  );

  const confirmPracticeProficiency = useCallback(
    (activityId: string, skillName: string, newProficiency: number) => {
      persistUpdate((prev) => {
        const withSkill = applySkillProficiencyToState(
          prev,
          skillName,
          newProficiency
        );
        return {
          ...withSkill,
          practiceActivities: (withSkill.practiceActivities ?? []).map((act) =>
            act.id === activityId && act.evaluation
              ? {
                  ...act,
                  evaluation: {
                    ...act.evaluation,
                    proficiencyConfirmed: true,
                  },
                }
              : act
          ),
        };
      });
    },
    [persistUpdate]
  );

  const value = useMemo<CareerOSContextValue>(
    () => ({
      state,
      metrics,
      nextBestAction,
      nextLearningAction,
      isHydrated,
      aiMode,
      resetCounter,
      updateProfile,
      setAssessment,
      selectCareerGoal,
      setSkillGap,
      updateSkillProficiency,
      addSkillToProfileAndGap,
      removeSkillFromProfileAndGap,
      setRoadmap,
      toggleRoadmapTask,
      addPersonalRoadmapTask,
      editRoadmapTask,
      deleteRoadmapTask,
      rescheduleOverdueTasks,
      setActiveRoadmapWeek,
      adjustWeeklyHoursBudget,
      addGeneratedProjects,
      toggleSaveProject,
      updateProjectStatus,
      updateProjectDetails,
      deleteProject,
      addProjectMilestone,
      editProjectMilestoneTitle,
      toggleProjectMilestoneTask,
      addOpportunity,
      editOpportunity,
      deleteOpportunity,
      saveOpportunityFit,
      updateApplicationStatus,
      appendAgentMessages,
      clearAgentChat,
      createAgentConversation,
      selectAgentConversation,
      renameAgentConversation,
      deleteAgentConversation,
      appendMessageToConversation,
      replaceLastAssistantMessage,
      resolveProposedAction,
      setWeeklyActionPlan,
      markWeeklyActionAddedToRoadmap,
      setResumeReview,
      acceptResumeBullet,
      addInterviewTurn,
      updateInterviewTurn,
      addGeneratedLearningRecommendations,
      addCustomLearningResource,
      updateLearningResource,
      setLearningResourceStatus,
      removeLearningResource,
      addPracticeActivity,
      submitPracticeEvaluation,
      confirmPracticeProficiency,
      addRecommendation,
      resetDemoData,
    }),
    [
      state,
      metrics,
      nextBestAction,
      nextLearningAction,
      isHydrated,
      aiMode,
      resetCounter,
      updateProfile,
      setAssessment,
      selectCareerGoal,
      setSkillGap,
      updateSkillProficiency,
      addSkillToProfileAndGap,
      removeSkillFromProfileAndGap,
      setRoadmap,
      toggleRoadmapTask,
      addPersonalRoadmapTask,
      editRoadmapTask,
      deleteRoadmapTask,
      rescheduleOverdueTasks,
      setActiveRoadmapWeek,
      adjustWeeklyHoursBudget,
      addGeneratedProjects,
      toggleSaveProject,
      updateProjectStatus,
      updateProjectDetails,
      deleteProject,
      addProjectMilestone,
      editProjectMilestoneTitle,
      toggleProjectMilestoneTask,
      addOpportunity,
      editOpportunity,
      deleteOpportunity,
      saveOpportunityFit,
      updateApplicationStatus,
      appendAgentMessages,
      clearAgentChat,
      createAgentConversation,
      selectAgentConversation,
      renameAgentConversation,
      deleteAgentConversation,
      appendMessageToConversation,
      replaceLastAssistantMessage,
      resolveProposedAction,
      setWeeklyActionPlan,
      markWeeklyActionAddedToRoadmap,
      setResumeReview,
      acceptResumeBullet,
      addInterviewTurn,
      updateInterviewTurn,
      addGeneratedLearningRecommendations,
      addCustomLearningResource,
      updateLearningResource,
      setLearningResourceStatus,
      removeLearningResource,
      addPracticeActivity,
      submitPracticeEvaluation,
      confirmPracticeProficiency,
      addRecommendation,
      resetDemoData,
    ]
  );

  return (
    <CareerOSContext.Provider value={value}>
      {children}
    </CareerOSContext.Provider>
  );
}

export function useCareerOS(): CareerOSContextValue {
  const ctx = useContext(CareerOSContext);
  if (!ctx) {
    throw new Error("useCareerOS must be used inside CareerOSProvider");
  }
  return ctx;
}
