import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { buildRoadmapPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoRoadmap } from "@/services/ai/demoFallbacks";
import type {
  CareerAssessment,
  CareerRoadmap,
  PortfolioProject,
  RoadmapPhase,
  RoadmapTask,
  RoadmapTaskCategory,
  SkillGapAnalysis,
  SkillPriority,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
  weeklyHoursBudget: z.number().min(3).max(40).optional(),
  preserveCompleted: z.boolean().optional(),
});

const generatedTaskSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(500),
  category: z.enum([
    "Learning",
    "Practice",
    "Project",
    "Assessment",
    "Career Preparation",
  ]),
  estimatedMinutes: z.number().min(15).max(240),
  priority: z.enum(["high", "medium", "low"]),
  relatedSkill: z.string().min(1).max(100),
  resourceTitle: z.string().min(1).max(160),
  exerciseOrResource: z.string().min(3).max(400),
});

const generatedWeekSchema = z.object({
  weekNumber: z.number().int().min(1).max(14),
  dateRange: z.string().min(3).max(60),
  milestoneTitle: z.string().min(3).max(160),
  focusArea: z.string().min(2).max(120),
  objective: z.string().min(5).max(400),
  skillsCovered: z.array(z.string().min(1).max(100)).min(1),
  expectedOutcome: z.string().min(5).max(350),
  estimatedHours: z.number().min(1).max(40),
  completionCriteria: z.string().min(5).max(350),
  tasks: z.array(generatedTaskSchema).min(1).max(6),
});

const generatedPhaseSchema = z.object({
  monthNumber: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  title: z.string().min(3).max(140),
  objective: z.string().min(5).max(400),
  weeks: z.array(generatedWeekSchema).min(3).max(6),
});

const generatedRoadmapOutputSchema = z.object({
  insufficientContext: z.boolean(),
  missingInformationPrompt: z.string().optional(),
  phases: z.array(generatedPhaseSchema),
});

const ROADMAP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    insufficientContext: { type: Type.BOOLEAN },
    missingInformationPrompt: { type: Type.STRING },
    phases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          monthNumber: { type: Type.INTEGER },
          title: { type: Type.STRING },
          objective: { type: Type.STRING },
          weeks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                weekNumber: { type: Type.INTEGER },
                dateRange: { type: Type.STRING },
                milestoneTitle: { type: Type.STRING },
                focusArea: { type: Type.STRING },
                objective: { type: Type.STRING },
                skillsCovered: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                expectedOutcome: { type: Type.STRING },
                estimatedHours: { type: Type.NUMBER },
                completionCriteria: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      category: {
                        type: Type.STRING,
                        enum: [
                          "Learning",
                          "Practice",
                          "Project",
                          "Assessment",
                          "Career Preparation",
                        ],
                      },
                      estimatedMinutes: { type: Type.NUMBER },
                      priority: {
                        type: Type.STRING,
                        enum: ["high", "medium", "low"],
                      },
                      relatedSkill: { type: Type.STRING },
                      resourceTitle: { type: Type.STRING },
                      exerciseOrResource: { type: Type.STRING },
                    },
                    required: [
                      "title",
                      "description",
                      "category",
                      "estimatedMinutes",
                      "priority",
                      "relatedSkill",
                      "resourceTitle",
                      "exerciseOrResource",
                    ],
                  },
                },
              },
              required: [
                "weekNumber",
                "dateRange",
                "milestoneTitle",
                "focusArea",
                "objective",
                "skillsCovered",
                "expectedOutcome",
                "estimatedHours",
                "completionCriteria",
                "tasks",
              ],
            },
          },
        },
        required: ["monthNumber", "title", "objective", "weeks"],
      },
    },
  },
  required: ["insufficientContext", "phases"],
};

function collectPreservedCompletedTasks(
  prevRoadmap: CareerRoadmap | null
): RoadmapTask[] {
  if (!prevRoadmap) return [];
  const currentCompleted = prevRoadmap.phases
    .flatMap((p) => p.weeks)
    .flatMap((w) => w.tasks)
    .filter((t) => t.completed);

  const prior = prevRoadmap.preservedCompletedTasks ?? [];
  const merged = new Map<string, RoadmapTask>();
  for (const task of [...prior, ...currentCompleted]) {
    merged.set(task.id, task);
  }
  return Array.from(merged.values());
}

function normalizeCategory(raw: string): RoadmapTaskCategory {
  if (
    raw === "Learning" ||
    raw === "Practice" ||
    raw === "Project" ||
    raw === "Assessment" ||
    raw === "Career Preparation"
  ) {
    return raw;
  }
  return "Practice";
}

function normalizePriority(raw: string): SkillPriority {
  if (raw === "high" || raw === "medium" || raw === "low") return raw;
  return "medium";
}

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "roadmap");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid roadmap request payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data.profile;
    const assessment = (parsed.data.assessment ?? null) as CareerAssessment | null;
    const skillGap = (parsed.data.skillGap ?? null) as SkillGapAnalysis | null;
    const prevRoadmap = (parsed.data.roadmap ?? null) as CareerRoadmap | null;
    const projects = (parsed.data.projects ?? []) as PortfolioProject[];
    const weeklyHoursBudget = parsed.data.weeklyHoursBudget ?? prevRoadmap?.weeklyHoursBudget ?? 9;
    const preserveCompleted = parsed.data.preserveCompleted !== false;

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;

    if (!profile.careerGoal.trim() || totalSkills < 2) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt: !profile.careerGoal.trim()
          ? "Please select or enter a Target Career Goal in Profile & Discovery before generating a 90-day roadmap."
          : "Please add at least 2 technical or soft skills in your profile so CareerOS can build a realistic roadmap without guessing your baseline.",
        roadmap: null,
      });
    }

    const preservedCompletedTasks = preserveCompleted
      ? collectPreservedCompletedTasks(prevRoadmap)
      : [];
    const preservedTitles = preservedCompletedTasks.map((t) => t.title);
    const previousGoal =
      prevRoadmap &&
      prevRoadmap.targetCareer.toLowerCase() !== profile.careerGoal.toLowerCase()
        ? prevRoadmap.targetCareer
        : undefined;

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      const basePrompt = buildRoadmapPrompt(
        { profile, assessment, skillGap, roadmap: prevRoadmap, projects },
        weeklyHoursBudget,
        preservedTitles
      );

      let lastValidationError = "";

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const promptToSend =
            attempt === 0
              ? basePrompt
              : `${basePrompt}\n\nREPAIR INSTRUCTION: Your previous response failed schema validation (${lastValidationError}). Return strictly 3 phases (monthNumber 1, 2, 3) with 12-13 weeks total and all required fields.`;

          const response = await client.models.generateContent({
            model: getGeminiModel(),
            contents: promptToSend,
            config: {
              responseMimeType: "application/json",
              responseSchema: ROADMAP_RESPONSE_SCHEMA,
            },
          });

          const text = response.text;
          if (!text) {
            lastValidationError = "Empty response text from Gemini";
            continue;
          }

          const rawJson = JSON.parse(text) as unknown;
          const validated = generatedRoadmapOutputSchema.safeParse(rawJson);

          if (!validated.success) {
            lastValidationError = validated.error.issues
              .slice(0, 3)
              .map((i) => `${i.path.join(".")}: ${i.message}`)
              .join("; ");
            continue;
          }

          if (validated.data.insufficientContext) {
            return NextResponse.json({
              mode: "live",
              insufficientContext: true,
              missingInformationPrompt:
                validated.data.missingInformationPrompt ||
                "Additional profile details are needed to build an accurate 90-day roadmap.",
              roadmap: null,
            });
          }

          const totalWeeks = validated.data.phases.reduce(
            (sum, p) => sum + p.weeks.length,
            0
          );
          if (validated.data.phases.length !== 3 || totalWeeks < 10) {
            lastValidationError = `Expected 3 phases and ~13 weeks, got ${validated.data.phases.length} phases and ${totalWeeks} weeks`;
            continue;
          }

          const savedProjects = projects.filter((p) => p.saved);
          const phases: RoadmapPhase[] = validated.data.phases.map((phase) => ({
            monthNumber: phase.monthNumber,
            title: phase.title,
            objective: phase.objective,
            weeks: phase.weeks.map((week) => ({
              weekNumber: week.weekNumber,
              dateRange: week.dateRange,
              milestoneTitle: week.milestoneTitle,
              focusArea: week.focusArea,
              objective: week.objective,
              skillsCovered: week.skillsCovered,
              expectedOutcome: week.expectedOutcome,
              estimatedHours: week.estimatedHours,
              completionCriteria: week.completionCriteria,
              tasks: week.tasks.map((task, idx) => {
                const matchedProject =
                  task.category === "Project"
                    ? savedProjects.find(
                        (p) =>
                          task.title
                            .toLowerCase()
                            .includes(p.title.split(":")[0]?.toLowerCase() ?? "") ||
                          task.description
                            .toLowerCase()
                            .includes(p.title.split(":")[0]?.toLowerCase() ?? "")
                      ) ?? savedProjects[0]
                    : undefined;

                return {
                  id: `live-m${phase.monthNumber}-w${week.weekNumber}-t${idx + 1}`,
                  title: task.title,
                  description: task.description,
                  category: normalizeCategory(task.category),
                  estimatedMinutes: Math.round(task.estimatedMinutes),
                  priority: normalizePriority(task.priority),
                  relatedSkill: task.relatedSkill,
                  relatedProjectId: matchedProject?.id,
                  resourceTitle: task.resourceTitle,
                  // Explicitly avoid passing through unverified AI-invented URLs
                  exerciseOrResource: task.exerciseOrResource,
                  completed: false,
                };
              }),
            })),
          }));

          const now = new Date();
          const roadmap: CareerRoadmap = {
            targetCareer: profile.careerGoal,
            previousGoal,
            startDate: now.toISOString().slice(0, 10),
            targetEndDate: new Date(now.getTime() + 90 * 86400000)
              .toISOString()
              .slice(0, 10),
            currentWeekNumber: 1,
            weeklyHoursBudget,
            generatedAt: now.toISOString(),
            phases,
            mode: "live",
            isOutdated: false,
            adaptationNote:
              preservedCompletedTasks.length > 0
                ? `Generated for ${profile.careerGoal} while preserving ${preservedCompletedTasks.length} completed task(s) from prior progress.`
                : undefined,
            preservedCompletedTasks,
          };

          return NextResponse.json({
            mode: "live",
            insufficientContext: false,
            roadmap,
          });
        } catch (err) {
          lastValidationError = sanitizeAIErrorReason(err);
        }
      }

      const fallback = generateDemoRoadmap({
        profile,
        skillGap,
        projects,
        weeklyHoursBudget,
        preservedCompletedTasks,
        previousGoal,
      });

      return NextResponse.json({
        mode: "demo",
        insufficientContext: false,
        roadmap: fallback,
        notice: `Live Gemini roadmap request fell back after retry (${lastValidationError}). Showing clearly labelled Demo Mode roadmap.`,
      });
    }

    const demoRoadmap = generateDemoRoadmap({
      profile,
      skillGap,
      projects,
      weeklyHoursBudget,
      preservedCompletedTasks,
      previousGoal,
    });

    return NextResponse.json({
      mode: "demo",
      insufficientContext: false,
      roadmap: demoRoadmap,
      notice:
        "Running in Demo Mode (configure GEMINI_API_KEY in .env.local for live Gemini roadmap generation).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process roadmap generation request." },
      { status: 500 }
    );
  }
}
