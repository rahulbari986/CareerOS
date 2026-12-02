import type {
  CareerOSState,
  EducationLevel,
  LearningResourceItem,
  OpportunityApplication,
  OpportunityItem,
  PortfolioProject,
  PracticeActivityItem,
  SkillEntry,
  StudentProfile,
} from "@/types/career";
import type { StorageRepository } from "./repository";
import { createDemoState } from "./demoData";

const STORAGE_KEY = "careeros_ai_state_v1";

const VALID_EDUCATION_LEVELS: ReadonlySet<EducationLevel> = new Set([
  "High School",
  "Undergraduate",
  "Graduate",
  "Bootcamp / Self-Taught",
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  return value.filter((item): item is string => typeof item === "string");
}

function sanitizeSkillEntries(
  value: unknown,
  fallbackCategory: "technical" | "soft",
  fallback: SkillEntry[]
): SkillEntry[] {
  if (!Array.isArray(value)) return fallback;
  return value
    .filter(isPlainRecord)
    .map((entry) => ({
      name: typeof entry.name === "string" ? entry.name.trim() : "",
      proficiency:
        typeof entry.proficiency === "number" &&
        Number.isFinite(entry.proficiency)
          ? Math.max(0, Math.min(100, Math.round(entry.proficiency)))
          : 40,
      category:
        entry.category === "technical" || entry.category === "soft"
          ? entry.category
          : fallbackCategory,
    }))
    .filter((entry) => entry.name.length > 0);
}

function sanitizeProfile(
  rawProfile: unknown,
  fallbackProfile: StudentProfile
): StudentProfile | null {
  if (!isPlainRecord(rawProfile)) return null;
  if (typeof rawProfile.name !== "string" || !rawProfile.name.trim()) {
    return null;
  }

  return {
    id:
      typeof rawProfile.id === "string" && rawProfile.id.trim()
        ? rawProfile.id
        : fallbackProfile.id,
    name: rawProfile.name.trim(),
    educationLevel: VALID_EDUCATION_LEVELS.has(
      rawProfile.educationLevel as EducationLevel
    )
      ? (rawProfile.educationLevel as EducationLevel)
      : fallbackProfile.educationLevel,
    degree:
      typeof rawProfile.degree === "string"
        ? rawProfile.degree
        : fallbackProfile.degree,
    branch:
      typeof rawProfile.branch === "string"
        ? rawProfile.branch
        : fallbackProfile.branch,
    academicYear:
      typeof rawProfile.academicYear === "string"
        ? rawProfile.academicYear
        : fallbackProfile.academicYear,
    subjects: sanitizeStringArray(rawProfile.subjects, fallbackProfile.subjects),
    interests: sanitizeStringArray(
      rawProfile.interests,
      fallbackProfile.interests
    ),
    technicalSkills: sanitizeSkillEntries(
      rawProfile.technicalSkills,
      "technical",
      fallbackProfile.technicalSkills
    ),
    softSkills: sanitizeSkillEntries(
      rawProfile.softSkills,
      "soft",
      fallbackProfile.softSkills
    ),
    experience: sanitizeStringArray(
      rawProfile.experience,
      fallbackProfile.experience
    ),
    projectsSummary: sanitizeStringArray(
      rawProfile.projectsSummary,
      fallbackProfile.projectsSummary
    ),
    preferredDomains: sanitizeStringArray(
      rawProfile.preferredDomains,
      fallbackProfile.preferredDomains
    ),
    careerGoal:
      typeof rawProfile.careerGoal === "string"
        ? rawProfile.careerGoal
        : fallbackProfile.careerGoal,
    updatedAt:
      typeof rawProfile.updatedAt === "string"
        ? rawProfile.updatedAt
        : fallbackProfile.updatedAt,
  };
}

export function sanitizeLoadedCareerOSState(rawInput: unknown): CareerOSState {
  const fallback = createDemoState();
  if (!isPlainRecord(rawInput)) {
    return fallback;
  }

  const cleanProfile = sanitizeProfile(rawInput.profile, fallback.profile);
  if (!cleanProfile) {
    return fallback;
  }

  const parsed = rawInput as Partial<CareerOSState>;

  const validMessages = Array.isArray(parsed.agentMessages)
    ? parsed.agentMessages.filter(isPlainRecord)
    : [];

  const rawConversations = Array.isArray(parsed.agentConversations)
    ? parsed.agentConversations.filter(
        (c) => isPlainRecord(c) && typeof c.id === "string"
      )
    : [];

  const mergedConversations =
    rawConversations.length > 0
      ? rawConversations
      : [
          {
            id: "conv-default-1",
            title: "Career Coaching",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            messages:
              validMessages.length > 0 ? validMessages : fallback.agentMessages,
          },
        ];

  const validProjects: PortfolioProject[] = Array.isArray(parsed.projects)
    ? parsed.projects.filter(
        (p): p is PortfolioProject =>
          isPlainRecord(p) &&
          typeof p.id === "string" &&
          typeof p.title === "string"
      )
    : fallback.projects;

  const validLearningResources: LearningResourceItem[] = Array.isArray(
    parsed.learningResources
  )
    ? parsed.learningResources.filter(
        (r): r is LearningResourceItem =>
          isPlainRecord(r) &&
          typeof r.id === "string" &&
          typeof r.title === "string"
      )
    : (fallback.learningResources ?? []);

  const validPracticeActivities: PracticeActivityItem[] = Array.isArray(
    parsed.practiceActivities
  )
    ? parsed.practiceActivities.filter(
        (a): a is PracticeActivityItem =>
          isPlainRecord(a) &&
          typeof a.id === "string" &&
          typeof a.title === "string"
      )
    : (fallback.practiceActivities ?? []);

  const validOpportunities: OpportunityItem[] =
    Array.isArray(parsed.opportunities) && parsed.opportunities.length > 0
      ? parsed.opportunities
          .filter(
            (opp): opp is OpportunityItem =>
              isPlainRecord(opp) &&
              typeof opp.id === "string" &&
              typeof opp.title === "string"
          )
          .map((opp) => ({
            ...opp,
            source: opp.source ?? (opp.isSampleData ? "sample" : "user"),
          }))
      : fallback.opportunities;

  const validApplications: OpportunityApplication[] = Array.isArray(
    parsed.applications
  )
    ? parsed.applications.filter(
        (app): app is OpportunityApplication =>
          isPlainRecord(app) &&
          typeof app.opportunityId === "string" &&
          typeof app.status === "string"
      )
    : fallback.applications;

  return {
    ...fallback,
    profile: cleanProfile,
    assessment: isPlainRecord(parsed.assessment)
      ? (parsed.assessment as CareerOSState["assessment"])
      : fallback.assessment,
    skillGap: isPlainRecord(parsed.skillGap)
      ? (parsed.skillGap as CareerOSState["skillGap"])
      : fallback.skillGap,
    roadmap: isPlainRecord(parsed.roadmap)
      ? (parsed.roadmap as CareerOSState["roadmap"])
      : fallback.roadmap,
    projects: validProjects,
    opportunities: validOpportunities,
    applications: validApplications,
    agentMessages:
      validMessages.length > 0
        ? (validMessages as CareerOSState["agentMessages"])
        : fallback.agentMessages,
    agentConversations:
      mergedConversations as CareerOSState["agentConversations"],
    activeConversationId:
      typeof parsed.activeConversationId === "string"
        ? parsed.activeConversationId
        : mergedConversations[0]?.id,
    weeklyActionPlan: isPlainRecord(parsed.weeklyActionPlan)
      ? (parsed.weeklyActionPlan as CareerOSState["weeklyActionPlan"])
      : fallback.weeklyActionPlan,
    learningResources: validLearningResources,
    practiceActivities: validPracticeActivities,
    resumeReview: isPlainRecord(parsed.resumeReview)
      ? (parsed.resumeReview as CareerOSState["resumeReview"])
      : fallback.resumeReview,
    interviewHistory: Array.isArray(parsed.interviewHistory)
      ? (parsed.interviewHistory.filter(
          (item) => isPlainRecord(item) && typeof item.id === "string"
        ) as CareerOSState["interviewHistory"])
      : fallback.interviewHistory,
    recentRecommendations: Array.isArray(parsed.recentRecommendations)
      ? (parsed.recentRecommendations.filter(
          (item) => isPlainRecord(item) && typeof item.id === "string"
        ) as CareerOSState["recentRecommendations"])
      : fallback.recentRecommendations,
    streakDays:
      typeof parsed.streakDays === "number" &&
      Number.isFinite(parsed.streakDays)
        ? Math.max(0, Math.round(parsed.streakDays))
        : fallback.streakDays,
    lastActiveDate:
      typeof parsed.lastActiveDate === "string"
        ? parsed.lastActiveDate
        : fallback.lastActiveDate,
  };
}

export class LocalStorageRepository implements StorageRepository {
  async loadState(): Promise<CareerOSState> {
    if (typeof window === "undefined") {
      return createDemoState();
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const demo = createDemoState();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
        return demo;
      }

      const parsed: unknown = JSON.parse(raw);
      const sanitized = sanitizeLoadedCareerOSState(parsed);
      if (
        !isPlainRecord(parsed) ||
        !isPlainRecord(parsed.profile) ||
        typeof parsed.profile.name !== "string" ||
        !parsed.profile.name.trim()
      ) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      }
      return sanitized;
    } catch {
      return createDemoState();
    }
  }

  async saveState(state: CareerOSState): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully in demo persistence
    }
  }

  async resetToDemo(): Promise<CareerOSState> {
    const demo = createDemoState();
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
      } catch {
        // Ignore storage write errors
      }
    }
    return demo;
  }
}

export const careerStorageRepo: StorageRepository = new LocalStorageRepository();
