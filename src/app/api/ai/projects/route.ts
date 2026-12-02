import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { buildProjectsPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoProjects } from "@/services/ai/demoFallbacks";
import type {
  CareerAssessment,
  CareerRoadmap,
  PortfolioProject,
  ProjectDifficulty,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
});

const generatedProjectSchema = z.object({
  title: z.string().min(3).max(150),
  problemStatement: z.string().min(8).max(450),
  realWorldUseCase: z.string().min(8).max(400),
  careerMatchReason: z.string().min(8).max(400),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedDuration: z.string().min(2).max(60),
  techStack: z.array(z.string().min(1).max(60)).min(2).max(10),
  skillsPracticed: z.array(z.string().min(1).max(80)).min(1).max(8),
  features: z.array(z.string().min(3).max(200)).min(2).max(6),
  implementationSteps: z.array(z.string().min(3).max(220)).min(2).max(6),
  milestones: z
    .array(
      z.object({
        title: z.string().min(3).max(140),
        tasks: z.array(z.string().min(3).max(160)).min(1).max(5),
      })
    )
    .min(2)
    .max(5),
  expectedOutcome: z.string().min(8).max(350),
  githubSuggestions: z.array(z.string().min(4).max(200)).min(1).max(5),
});

const projectsOutputSchema = z.object({
  insufficientContext: z.boolean(),
  missingInformationPrompt: z.string().optional(),
  projects: z.array(generatedProjectSchema),
});

function normalizeDifficulty(raw: string): ProjectDifficulty {
  if (raw === "beginner" || raw === "intermediate" || raw === "advanced") {
    return raw;
  }
  return "intermediate";
}

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "projects");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid project generation payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data.profile;
    const assessment = (parsed.data.assessment ?? null) as CareerAssessment | null;
    const skillGap = (parsed.data.skillGap ?? null) as SkillGapAnalysis | null;
    const roadmap = (parsed.data.roadmap ?? null) as CareerRoadmap | null;
    const existingProjects = (parsed.data.projects ?? []) as PortfolioProject[];

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;

    if (!profile.careerGoal.trim() || totalSkills < 2) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt: !profile.careerGoal.trim()
          ? "Please select a Target Career Goal in Profile & Discovery before generating personalized projects."
          : "Please add at least 2 skills in your profile so CareerOS can design projects matched to your background.",
        projects: [],
      });
    }

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildProjectsPrompt({
            profile,
            assessment,
            skillGap,
            roadmap,
            projects: existingProjects,
          }),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                insufficientContext: { type: Type.BOOLEAN },
                missingInformationPrompt: { type: Type.STRING },
                projects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      problemStatement: { type: Type.STRING },
                      realWorldUseCase: { type: Type.STRING },
                      careerMatchReason: { type: Type.STRING },
                      difficulty: {
                        type: Type.STRING,
                        enum: ["beginner", "intermediate", "advanced"],
                      },
                      estimatedDuration: { type: Type.STRING },
                      techStack: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      skillsPracticed: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      features: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      implementationSteps: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      milestones: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            tasks: {
                              type: Type.ARRAY,
                              items: { type: Type.STRING },
                            },
                          },
                          required: ["title", "tasks"],
                        },
                      },
                      expectedOutcome: { type: Type.STRING },
                      githubSuggestions: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      "title",
                      "problemStatement",
                      "realWorldUseCase",
                      "careerMatchReason",
                      "difficulty",
                      "estimatedDuration",
                      "techStack",
                      "skillsPracticed",
                      "features",
                      "implementationSteps",
                      "milestones",
                      "expectedOutcome",
                      "githubSuggestions",
                    ],
                  },
                },
              },
              required: ["insufficientContext", "projects"],
            },
          },
        });

        const text = response.text;
        if (text) {
          const validated = projectsOutputSchema.safeParse(JSON.parse(text));
          if (validated.success) {
            if (validated.data.insufficientContext) {
              return NextResponse.json({
                mode: "live",
                insufficientContext: true,
                missingInformationPrompt:
                  validated.data.missingInformationPrompt ||
                  "Please complete your profile details to generate personalized projects.",
                projects: [],
              });
            }

            if (validated.data.projects.length > 0) {
              const stamp = Date.now();
              const projects: PortfolioProject[] = validated.data.projects
                .slice(0, 3)
                .map((p, idx) => ({
                  id: `live-proj-${stamp}-${idx + 1}`,
                  title: p.title,
                  problemStatement: p.problemStatement,
                  realWorldUseCase: p.realWorldUseCase,
                  careerMatchReason: p.careerMatchReason,
                  difficulty: normalizeDifficulty(p.difficulty),
                  estimatedDuration: p.estimatedDuration,
                  techStack: p.techStack,
                  skillsPracticed: p.skillsPracticed,
                  features: p.features,
                  implementationSteps: p.implementationSteps,
                  milestones: p.milestones.map((m, mIdx) => ({
                    id: `ms-${stamp}-${idx + 1}-${mIdx + 1}`,
                    title: m.title,
                    completed: false,
                    tasks: m.tasks.map((taskTitle, tIdx) => ({
                      id: `mst-${stamp}-${idx + 1}-${mIdx + 1}-${tIdx + 1}`,
                      title: taskTitle,
                      completed: false,
                    })),
                  })),
                  expectedOutcome: p.expectedOutcome,
                  githubSuggestions: p.githubSuggestions,
                  status: "idea",
                  saved: false,
                  // Never fabricate GitHub, live demo, or docs URLs
                  mode: "live",
                }));

              return NextResponse.json({
                mode: "live",
                insufficientContext: false,
                projects,
              });
            }
          }
        }
      } catch (err) {
        const message = sanitizeAIErrorReason(err);
        return NextResponse.json({
          mode: "demo",
          insufficientContext: false,
          projects: generateDemoProjects({
            profile,
            skillGap,
            existingProjects,
          }),
          notice: `Live Gemini call failed (${message}). Showing clearly labelled Demo Mode project ideas.`,
        });
      }
    }

    return NextResponse.json({
      mode: "demo",
      insufficientContext: false,
      projects: generateDemoProjects({
        profile,
        skillGap,
        existingProjects,
      }),
      notice:
        mode === "live"
          ? "Live Gemini call returned incomplete output. Showing clearly labelled Demo Mode project ideas."
          : "Running in Demo Mode (configure GEMINI_API_KEY in .env.local for live Gemini project ideas).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process project generation request." },
      { status: 500 }
    );
  }
}
