export type AIMode = "demo" | "live";

export type EducationLevel =
  | "High School"
  | "Undergraduate"
  | "Graduate"
  | "Bootcamp / Self-Taught";

export interface SkillEntry {
  name: string;
  proficiency: number; // 0 to 100
  category: "technical" | "soft";
}

export interface StudentProfile {
  id: string;
  name: string;
  email?: string;
  image?: string;
  educationLevel: EducationLevel;
  degree: string;
  branch: string;
  academicYear: string;
  subjects: string[];
  interests: string[];
  technicalSkills: SkillEntry[];
  softSkills: SkillEntry[];
  experience: string[];
  projectsSummary: string[];
  preferredDomains: string[];
  careerGoal: string;
  updatedAt: string;
}

export interface CareerRecommendation {
  id: string;
  title: string;
  matchScore: number;
  explanation: string;
  requiredSkills: string[];
  estimatedTimeline: string;
  learningPathSummary: string[];
}

export interface CareerAssessment {
  completedAt: string;
  recommendations: CareerRecommendation[];
  selectedCareerId: string | null;
  mode: AIMode;
}

export interface LearningResource {
  title: string;
  type: "Course" | "Docs" | "Practice" | "Video" | "Project";
  url: string;
  duration: string;
}

export type SkillGapStatus = "mastered" | "developing" | "missing";
export type SkillPriority = "high" | "medium" | "low";

export interface SkillGapItem {
  skill: string;
  category: "technical" | "soft";
  currentLevel: number; // 0 to 100
  requiredLevel: number; // 0 to 100
  currentRating?: number; // 1 to 5
  requiredRating?: number; // 1 to 5
  gapScore?: number; // 0 to 4
  status: SkillGapStatus;
  priority: SkillPriority;
  reasonForImportance?: string;
  recommendedLearningAction?: string;
  resources: LearningResource[];
}

export interface SkillGapAnalysis {
  targetCareer: string;
  readinessScore: number;
  summary?: string;
  items: SkillGapItem[];
  insufficientContext?: boolean;
  missingInformationPrompt?: string;
  isOutdated?: boolean;
  outdatedReason?: string;
  generatedAt: string;
  mode: AIMode;
}

export type RoadmapTaskCategory =
  | "Learning"
  | "Practice"
  | "Project"
  | "Assessment"
  | "Career Preparation";

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  category?: RoadmapTaskCategory;
  estimatedMinutes: number;
  priority?: SkillPriority;
  relatedSkill?: string;
  relatedProjectId?: string;
  resourceTitle: string;
  resourceUrl?: string;
  exerciseOrResource?: string;
  completed: boolean;
  completedAt?: string;
  isPersonal?: boolean;
  rescheduledFromWeek?: number;
  isAffectedBySkillChange?: boolean;
}

export interface RoadmapWeek {
  weekNumber: number;
  dateRange?: string;
  milestoneTitle: string;
  focusArea: string;
  objective?: string;
  skillsCovered?: string[];
  expectedOutcome?: string;
  estimatedHours?: number;
  completionCriteria?: string;
  tasks: RoadmapTask[];
}

export interface RoadmapPhase {
  monthNumber: 1 | 2 | 3;
  title: string;
  objective: string;
  weeks: RoadmapWeek[];
}

export interface CareerRoadmap {
  targetCareer: string;
  previousGoal?: string;
  startDate?: string;
  targetEndDate?: string;
  currentWeekNumber?: number;
  weeklyHoursBudget?: number;
  generatedAt: string;
  phases: RoadmapPhase[];
  mode: AIMode;
  isOutdated?: boolean;
  outdatedReason?: string;
  adaptationNote?: string;
  preservedCompletedTasks?: RoadmapTask[];
}

export type ProjectDifficulty = "beginner" | "intermediate" | "advanced";
export type ProjectStatus = "idea" | "in_progress" | "completed";

export interface ProjectMilestoneTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  tasks: ProjectMilestoneTask[];
  completed: boolean;
  linkedRoadmapTaskId?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  problemStatement: string;
  realWorldUseCase?: string;
  careerMatchReason?: string;
  difficulty: ProjectDifficulty;
  estimatedDuration?: string;
  techStack: string[];
  skillsPracticed?: string[];
  features: string[];
  implementationSteps: string[];
  milestones?: ProjectMilestone[];
  expectedOutcome: string;
  githubSuggestions: string[];
  status: ProjectStatus;
  saved: boolean;
  startDate?: string;
  targetDate?: string;
  personalNotes?: string;
  repoUrl?: string;
  liveDemoUrl?: string;
  docsUrl?: string;
  mode: AIMode;
}

export type OpportunityCategory =
  | "internship"
  | "job"
  | "hackathon"
  | "buildathon"
  | "ideathon"
  | "scholarship"
  | "competition"
  | "workshop"
  | "scholarship_workshop";

export interface OpportunityFitAnalysis {
  fitScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  eligibilityConcerns: string[];
  assessmentReasons: string[];
  recommendedPrepSteps: string[];
  mode: AIMode;
  evaluatedAt: string;
}

export interface OpportunityItem {
  id: string;
  category: OpportunityCategory;
  title: string;
  organization: string;
  description?: string;
  eligibility: string;
  location: string;
  deadline: string;
  applyUrl: string;
  source?: "sample" | "user";
  isSampleData: boolean;
  tags: string[];
  createdAt?: string;
  fitAnalysis?: OpportunityFitAnalysis;
}

export type ApplicationStatus =
  | "Interested"
  | "Saved"
  | "Applied"
  | "Assessment"
  | "Interview"
  | "Selected"
  | "Rejected";

export interface OpportunityApplication {
  opportunityId: string;
  status: ApplicationStatus;
  appliedDate?: string;
  followUpDate?: string;
  notes?: string;
  updatedAt: string;
}

export interface AgentActionLink {
  label: string;
  route: string;
}

export type AgentProposedActionType =
  | "add_roadmap_task"
  | "update_project_status"
  | "update_skill_proficiency"
  | "update_application_status";

export interface AgentProposedAction {
  id: string;
  type: AgentProposedActionType;
  title: string;
  summary: string;
  targetRoute: string;
  status: "pending" | "approved" | "dismissed";
  payload: {
    weekNumber?: number;
    taskTitle?: string;
    taskDescription?: string;
    estimatedMinutes?: number;
    relatedSkill?: string;
    projectId?: string;
    projectStatus?: ProjectStatus;
    skillName?: string;
    skillLevel?: number;
    opportunityId?: string;
    applicationStatus?: ApplicationStatus;
  };
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  mode?: AIMode;
  suggestedActions?: AgentActionLink[];
  proposedActions?: AgentProposedAction[];
}

export interface AgentConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AgentMessage[];
}

export interface NextBestAction {
  title: string;
  whyItMatters: string;
  estimatedTime: string;
  moduleLabel: string;
  route: string;
  insufficientContext?: boolean;
}

export interface WeeklyPlanAction {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  priority: SkillPriority;
  relatedSkillOrProject: string;
  expectedOutcome: string;
  addedToRoadmap?: boolean;
}

export interface WeeklyActionPlan {
  weeklyObjective: string;
  actions: WeeklyPlanAction[];
  generatedAt: string;
  mode: AIMode;
  insufficientContext?: boolean;
  missingInformationPrompt?: string;
}

export interface ResumeBulletImprovement {
  original: string;
  improved: string;
  reason: string;
  accepted?: boolean;
}

export interface ResumeReviewResult {
  targetRole: string;
  overallSummary: string;
  strengths: string[];
  missingSkills: string[];
  weakDescriptions: string[];
  improvedBullets: ResumeBulletImprovement[];
  mode: AIMode;
  reviewedAt: string;
}

export interface MockInterviewEvaluation {
  clarityScore: number;
  correctnessScore: number;
  depthScore: number;
  strengths: string[];
  improvements: string[];
  suggestedAnswer: string;
  disclaimer: string;
}

export interface MockInterviewTurn {
  id: string;
  targetRole: string;
  difficulty: ProjectDifficulty;
  questionType: "technical" | "behavioral";
  question: string;
  studentAnswer?: string;
  evaluation?: MockInterviewEvaluation;
  mode: AIMode;
  createdAt: string;
}

export interface AIRecommendation {
  id: string;
  title: string;
  summary: string;
  actionLabel: string;
  actionRoute: string;
  createdAt: string;
  mode: AIMode;
  isOutdated?: boolean;
}

export type LearningFormat =
  | "Documentation"
  | "Video"
  | "Course"
  | "Tutorial"
  | "Practice";

export type LearningStatus =
  | "recommended"
  | "saved"
  | "in_progress"
  | "completed";

export interface LearningResourceItem {
  id: string;
  title: string;
  skillCovered: string;
  description: string;
  format: LearningFormat;
  difficulty: ProjectDifficulty;
  estimatedMinutes: number;
  whyRecommended: string;
  sourceUrl?: string;
  searchSuggestion?: string;
  urlVerified: boolean;
  source: "ai" | "user" | "demo";
  status: LearningStatus;
  personalNotes?: string;
  loggedMinutes: number;
  relatedRoadmapTaskId?: string;
  relatedProjectId?: string;
  mode: AIMode;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export type PracticeActivityType =
  | "topic_exercise"
  | "coding_challenge"
  | "concept_question"
  | "short_assessment"
  | "project_task";

export interface PracticeEvaluation {
  scorePercent: number;
  passed: boolean;
  evaluationSummary: string;
  explanation: string;
  correctApproach: string;
  areasForImprovement: string[];
  recommendedNextExercise: string;
  suggestedProficiency?: number;
  proficiencyConfirmed?: boolean;
  disclaimer: string;
}

export interface PracticeActivityItem {
  id: string;
  title: string;
  skill: string;
  activityType: PracticeActivityType;
  difficulty: ProjectDifficulty;
  prompt: string;
  hints: string[];
  relatedProjectId?: string;
  relatedRoadmapTaskId?: string;
  studentAnswer?: string;
  evaluation?: PracticeEvaluation;
  durationMinutes: number;
  completed: boolean;
  mode: AIMode;
  createdAt: string;
  completedAt?: string;
}

export interface CareerOSState {
  profile: StudentProfile;
  assessment: CareerAssessment | null;
  skillGap: SkillGapAnalysis | null;
  roadmap: CareerRoadmap | null;
  projects: PortfolioProject[];
  opportunities: OpportunityItem[];
  applications: OpportunityApplication[];
  learningResources?: LearningResourceItem[];
  practiceActivities?: PracticeActivityItem[];
  agentMessages: AgentMessage[];
  agentConversations?: AgentConversation[];
  activeConversationId?: string;
  weeklyActionPlan?: WeeklyActionPlan | null;
  resumeReview?: ResumeReviewResult | null;
  interviewHistory?: MockInterviewTurn[];
  recentRecommendations: AIRecommendation[];
  streakDays: number;
  lastActiveDate: string;
}

export interface DerivedDashboardMetrics {
  overallReadiness: number;
  skillsMasteredCount: number;
  totalTrackedSkills: number;
  roadmapCompletionPercent: number;
  completedTasksCount: number;
  totalTasksCount: number;
  pendingTasksCount: number;
  overdueTasksCount: number;
  remainingMinutes: number;
  currentWeekNumber: number;
  weeklyTasks: RoadmapTask[];
  savedProjectsCount: number;
  activeApplicationsCount: number;
  learningCompletedCount: number;
  learningInProgressCount: number;
  learningSavedCount: number;
  totalLearningMinutes: number;
  practiceCompletedCount: number;
}
