import type { CareerOSState } from "@/types/career";

export interface EmptyUserSeed {
  email?: string;
  name?: string;
  image?: string;
}

/**
 * Creates a completely clean, unpopulated CareerOS workspace for a signed-in user.
 * No preloaded demo student data or sample opportunities are injected.
 */
export function createEmptyUserState(seed?: EmptyUserSeed): CareerOSState {
  const normalizedEmail = seed?.email?.toLowerCase().trim() || undefined;
  return {
    profile: {
      id: normalizedEmail || "user-profile",
      name: seed?.name?.trim() || "",
      email: normalizedEmail,
      image: seed?.image,
      educationLevel: "Undergraduate",
      degree: "",
      branch: "",
      academicYear: "",
      subjects: [],
      interests: [],
      technicalSkills: [],
      softSkills: [],
      experience: [],
      projectsSummary: [],
      preferredDomains: [],
      careerGoal: "",
      updatedAt: "",
    },
    assessment: null,
    skillGap: null,
    roadmap: null,
    projects: [],
    opportunities: [],
    applications: [],
    agentMessages: [],
    agentConversations: [],
    activeConversationId: undefined,
    weeklyActionPlan: null,
    learningResources: [],
    practiceActivities: [],
    resumeReview: null,
    interviewHistory: [],
    recentRecommendations: [],
    streakDays: 0,
    lastActiveDate: "",
  };
}
