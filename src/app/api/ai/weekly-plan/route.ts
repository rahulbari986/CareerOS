import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  executeGeminiJson,
  getAIMode,
} from "@/services/ai/client";
import { buildWeeklyPlanPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  requireAuthenticatedUser,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoWeeklyPlan } from "@/services/ai/demoFallbacks";
import type {
  CareerAssessment,
  CareerRoadmap,
  LearningResourceItem,
  OpportunityApplication,
  OpportunityItem,
  PortfolioProject,
  PracticeActivityItem,
  SkillGapAnalysis,
  StudentProfile,
  WeeklyActionPlan,
} from "@/types/career";

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
  opportunities: z.array(z.unknown()).optional(),
  applications: z.array(z.unknown()).optional(),
  learningResources: z.array(z.unknown()).optional(),
  practiceActivities: z.array(z.unknown()).optional(),
  weeklyHoursBudget: z.number().min(3).max(40).optional(),
});

const weeklyPlanOutputSchema = z.object({
  insufficientContext: z.boolean(),
  missingInformationPrompt: z.string().optional(),
  weeklyObjective: z.string().min(5).max(350),
  actions: z
    .array(
      z.object({
        title: z.string().min(3).max(150),
        description: z.string().min(5).max(400),
        estimatedMinutes: z.number().min(15).max(240),
        priority: z.enum(["high", "medium", "low"]),
        relatedSkillOrProject: z.string().min(1).max(120),
        expectedOutcome: z.string().min(5).max(300),
      })
    )
    .max(6),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  const limited = checkAIRateLimit(request, "weekly-plan", authResult.email);
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid weekly plan request payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data.profile;
    const assessment = (parsed.data.assessment ?? null) as CareerAssessment | null;
    const skillGap = (parsed.data.skillGap ?? null) as SkillGapAnalysis | null;
    const roadmap = (parsed.data.roadmap ?? null) as CareerRoadmap | null;
    const projects = (parsed.data.projects ?? []) as PortfolioProject[];
    const opportunities = (parsed.data.opportunities ?? []) as OpportunityItem[];
    const applications = (parsed.data.applications ?? []) as OpportunityApplication[];
    const learningResources = (parsed.data.learningResources ??
      []) as LearningResourceItem[];
    const practiceActivities = (parsed.data.practiceActivities ??
      []) as PracticeActivityItem[];
    const weeklyHoursBudget =
      parsed.data.weeklyHoursBudget ?? roadmap?.weeklyHoursBudget ?? 9;

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;
    if (!profile.careerGoal.trim() || totalSkills < 2) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt:
          "Please add at least 2 skills and select a target career goal in Profile & Discovery to generate a realistic weekly plan.",
        plan: null,
      });
    }

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const rawJson = await executeGeminiJson<unknown>(
          client,
          buildWeeklyPlanPrompt(
            {
              profile,
              assessment,
              skillGap,
              roadmap,
              projects,
              opportunities,
              applications,
              learningResources,
              practiceActivities,
            },
            weeklyHoursBudget
          ),
          {
            type: Type.OBJECT,
            properties: {
              insufficientContext: { type: Type.BOOLEAN },
              missingInformationPrompt: { type: Type.STRING },
              weeklyObjective: { type: Type.STRING },
              actions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    estimatedMinutes: { type: Type.NUMBER },
                    priority: {
                      type: Type.STRING,
                      enum: ["high", "medium", "low"],
                    },
                    relatedSkillOrProject: { type: Type.STRING },
                    expectedOutcome: { type: Type.STRING },
                  },
                  required: [
                    "title",
                    "description",
                    "estimatedMinutes",
                    "priority",
                    "relatedSkillOrProject",
                    "expectedOutcome",
                  ],
                },
              },
            },
            required: ["insufficientContext", "weeklyObjective", "actions"],
          }
        );

        if (rawJson) {
          const validated = weeklyPlanOutputSchema.safeParse(rawJson);
          if (validated.success) {
            if (validated.data.insufficientContext) {
              return NextResponse.json({
                mode: "live",
                insufficientContext: true,
                missingInformationPrompt:
                  validated.data.missingInformationPrompt ||
                  "Additional profile context is needed.",
                plan: null,
              });
            }

            if (validated.data.actions.length > 0) {
              const stamp = Date.now();
              const plan: WeeklyActionPlan = {
                weeklyObjective: validated.data.weeklyObjective,
                actions: validated.data.actions.slice(0, 5).map((a, idx) => ({
                  id: `live-wp-${stamp}-${idx + 1}`,
                  title: a.title,
                  description: a.description,
                  estimatedMinutes: Math.round(a.estimatedMinutes),
                  priority: a.priority,
                  relatedSkillOrProject: a.relatedSkillOrProject,
                  expectedOutcome: a.expectedOutcome,
                })),
                generatedAt: new Date().toISOString(),
                mode: "live",
                insufficientContext: false,
              };

              return NextResponse.json({
                mode: "live",
                insufficientContext: false,
                plan,
              });
            }
          }
        }
      } catch (err) {
        const msg = sanitizeAIErrorReason(err);
        return NextResponse.json({
          mode: "demo",
          insufficientContext: false,
          plan: generateDemoWeeklyPlan({
            profile,
            skillGap,
            roadmap,
            projects,
            weeklyHoursBudget,
          }),
          notice: `Weekly plan fell back (${msg}). Built focused actions from your active backlog.`,
        });
      }
    }

    return NextResponse.json({
      mode: "demo",
      insufficientContext: false,
      plan: generateDemoWeeklyPlan({
        profile,
        skillGap,
        roadmap,
        projects,
        weeklyHoursBudget,
      }),
      notice:
        mode === "live"
          ? "AI weekly plan returned incomplete output. Built focused actions from your active backlog."
          : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate weekly career action plan." },
      { status: 500 }
    );
  }
}
