import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { buildCareerAgentChatPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoAgentReply } from "@/services/ai/demoFallbacks";
import type {
  AgentActionLink,
  AgentProposedAction,
  CareerAssessment,
  CareerRoadmap,
  LearningResourceItem,
  OpportunityApplication,
  OpportunityItem,
  PortfolioProject,
  PracticeActivityItem,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(20)
    .optional(),
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
  opportunities: z.array(z.unknown()).optional(),
  applications: z.array(z.unknown()).optional(),
  learningResources: z.array(z.unknown()).optional(),
  practiceActivities: z.array(z.unknown()).optional(),
});

const chatOutputSchema = z.object({
  reply: z.string().min(3).max(6000),
  suggestedActions: z
    .array(
      z.object({
        label: z.string().min(2).max(80),
        route: z.enum([
          "/dashboard",
          "/profile",
          "/skills",
          "/roadmap",
          "/projects",
          "/opportunities",
          "/learning",
          "/agent",
        ]),
      })
    )
    .max(3)
    .optional(),
  proposedActions: z
    .array(
      z.object({
        type: z.enum([
          "add_roadmap_task",
          "update_project_status",
          "update_skill_proficiency",
          "update_application_status",
        ]),
        title: z.string().min(3).max(160),
        summary: z.string().min(3).max(300),
        targetRoute: z.enum([
          "/skills",
          "/roadmap",
          "/projects",
          "/opportunities",
        ]),
        weekNumber: z.number().int().min(1).max(13).optional(),
        taskTitle: z.string().max(160).optional(),
        taskDescription: z.string().max(400).optional(),
        estimatedMinutes: z.number().min(15).max(180).optional(),
        relatedSkill: z.string().max(100).optional(),
        projectId: z.string().max(120).optional(),
        projectStatus: z.enum(["idea", "in_progress", "completed"]).optional(),
        skillName: z.string().max(100).optional(),
        skillLevel: z.number().min(0).max(100).optional(),
        opportunityId: z.string().max(120).optional(),
        applicationStatus: z
          .enum([
            "Interested",
            "Saved",
            "Applied",
            "Assessment",
            "Interview",
            "Selected",
            "Rejected",
          ])
          .optional(),
      })
    )
    .max(2)
    .optional(),
});

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "chat");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid chat request payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { message, history = [] } = parsed.data;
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

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildCareerAgentChatPrompt(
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
            message,
            history
          ),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: { type: Type.STRING },
                suggestedActions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      route: {
                        type: Type.STRING,
                        enum: [
                          "/dashboard",
                          "/profile",
                          "/skills",
                          "/roadmap",
                          "/projects",
                          "/opportunities",
                          "/learning",
                          "/agent",
                        ],
                      },
                    },
                    required: ["label", "route"],
                  },
                },
                proposedActions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        enum: [
                          "add_roadmap_task",
                          "update_project_status",
                          "update_skill_proficiency",
                          "update_application_status",
                        ],
                      },
                      title: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      targetRoute: {
                        type: Type.STRING,
                        enum: [
                          "/skills",
                          "/roadmap",
                          "/projects",
                          "/opportunities",
                        ],
                      },
                      weekNumber: { type: Type.INTEGER },
                      taskTitle: { type: Type.STRING },
                      taskDescription: { type: Type.STRING },
                      estimatedMinutes: { type: Type.NUMBER },
                      relatedSkill: { type: Type.STRING },
                      projectId: { type: Type.STRING },
                      projectStatus: {
                        type: Type.STRING,
                        enum: ["idea", "in_progress", "completed"],
                      },
                      skillName: { type: Type.STRING },
                      skillLevel: { type: Type.NUMBER },
                      opportunityId: { type: Type.STRING },
                      applicationStatus: {
                        type: Type.STRING,
                        enum: [
                          "Interested",
                          "Saved",
                          "Applied",
                          "Assessment",
                          "Interview",
                          "Selected",
                          "Rejected",
                        ],
                      },
                    },
                    required: ["type", "title", "summary", "targetRoute"],
                  },
                },
              },
              required: ["reply"],
            },
          },
        });

        const text = response.text;
        if (text) {
          const validated = chatOutputSchema.safeParse(JSON.parse(text));
          if (validated.success) {
            const validProjectIds = new Set(projects.map((pr) => pr.id));
            const validOpportunityIds = new Set(opportunities.map((op) => op.id));
            const stamp = Date.now();
            const proposedActions: AgentProposedAction[] = (
              validated.data.proposedActions ?? []
            )
              .filter((p) => {
                if (p.type === "update_project_status") {
                  return (
                    Boolean(p.projectId) &&
                    Boolean(p.projectStatus) &&
                    validProjectIds.has(p.projectId as string)
                  );
                }
                if (p.type === "update_application_status") {
                  return (
                    Boolean(p.opportunityId) &&
                    Boolean(p.applicationStatus) &&
                    validOpportunityIds.has(p.opportunityId as string)
                  );
                }
                if (p.type === "update_skill_proficiency") {
                  return Boolean(p.skillName?.trim()) && p.skillLevel !== undefined;
                }
                return true;
              })
              .map((p, idx) => ({
                id: `prop-${stamp}-${idx + 1}`,
                type: p.type,
                title: p.title,
                summary: p.summary,
                targetRoute: p.targetRoute,
                status: "pending",
                payload: {
                  weekNumber: p.weekNumber,
                  taskTitle: p.taskTitle,
                  taskDescription: p.taskDescription,
                  estimatedMinutes: p.estimatedMinutes,
                  relatedSkill: p.relatedSkill,
                  projectId: p.projectId,
                  projectStatus: p.projectStatus,
                  skillName: p.skillName,
                  skillLevel: p.skillLevel,
                  opportunityId: p.opportunityId,
                  applicationStatus: p.applicationStatus,
                },
              }));

            const suggestedActions: AgentActionLink[] =
              validated.data.suggestedActions ?? [];

            return NextResponse.json({
              mode: "live",
              reply: validated.data.reply,
              suggestedActions,
              proposedActions,
            });
          }
        }
      } catch (err) {
        const errMsg = sanitizeAIErrorReason(err);
        const fallback = generateDemoAgentReply({
          profile,
          skillGap,
          roadmap,
          projects,
          opportunities,
          applications,
          userMessage: message,
        });
        return NextResponse.json({
          mode: "demo",
          ...fallback,
          notice: `Live Gemini chat fell back (${errMsg}). Showing Demo Mode sample guidance.`,
        });
      }
    }

    const fallback = generateDemoAgentReply({
      profile,
      skillGap,
      roadmap,
      projects,
      opportunities,
      applications,
      userMessage: message,
    });

    return NextResponse.json({
      mode: "demo",
      ...fallback,
      notice:
        mode === "live"
          ? "Live Gemini call returned incomplete output. Showing Demo Mode guidance."
          : "Running in Demo Mode (configure GEMINI_API_KEY in .env.local for live Gemini coaching).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process AI Career Agent request." },
      { status: 500 }
    );
  }
}
