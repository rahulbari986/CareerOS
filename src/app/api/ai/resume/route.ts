import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import {
  buildMockInterviewEvalPrompt,
  buildMockInterviewQuestionPrompt,
  buildResumeReviewPrompt,
} from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import {
  generateDemoInterviewEval,
  generateDemoInterviewQuestion,
  generateDemoResumeReview,
} from "@/services/ai/demoFallbacks";
import type {
  CareerAssessment,
  CareerRoadmap,
  MockInterviewEvaluation,
  PortfolioProject,
  ResumeReviewResult,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("review_resume"),
    profile: profileSchema,
    skillGap: z.unknown().nullable().optional(),
    roadmap: z.unknown().nullable().optional(),
    projects: z.array(z.unknown()).optional(),
    resumeText: z.string().min(20).max(15000),
    targetRole: z.string().min(2).max(140),
  }),
  z.object({
    action: z.literal("generate_question"),
    profile: profileSchema,
    assessment: z.unknown().nullable().optional(),
    skillGap: z.unknown().nullable().optional(),
    projects: z.array(z.unknown()).optional(),
    targetRole: z.string().min(2).max(140),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    questionType: z.enum(["technical", "behavioral"]),
    previousQuestions: z.array(z.string().max(500)).max(20).optional(),
  }),
  z.object({
    action: z.literal("evaluate_answer"),
    profile: profileSchema,
    skillGap: z.unknown().nullable().optional(),
    projects: z.array(z.unknown()).optional(),
    targetRole: z.string().min(2).max(140),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    question: z.string().min(5).max(800),
    studentAnswer: z.string().min(5).max(6000),
  }),
]);

const resumeOutputSchema = z.object({
  overallSummary: z.string().min(5).max(600),
  strengths: z.array(z.string().min(3).max(250)).min(1).max(6),
  missingSkills: z.array(z.string().min(1).max(120)).max(8),
  weakDescriptions: z.array(z.string().min(3).max(300)).max(6),
  improvedBullets: z
    .array(
      z.object({
        original: z.string().min(3).max(350),
        improved: z.string().min(5).max(400),
        reason: z.string().min(3).max(250),
      })
    )
    .min(1)
    .max(5),
});

const questionOutputSchema = z.object({
  question: z.string().min(8).max(800),
  focusArea: z.string().min(2).max(120),
});

const evalOutputSchema = z.object({
  clarityScore: z.number().min(1).max(5),
  correctnessScore: z.number().min(1).max(5),
  depthScore: z.number().min(1).max(5),
  strengths: z.array(z.string().min(3).max(250)).min(1).max(5),
  improvements: z.array(z.string().min(3).max(250)).min(1).max(5),
  suggestedAnswer: z.string().min(10).max(1500),
});

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "resume");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid resume or interview preparation payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const mode = getAIMode();
    const client = createGeminiClient();
    const data = parsed.data;
    const profile: StudentProfile = data.profile;
    const skillGap = (data.skillGap ?? null) as SkillGapAnalysis | null;
    const projects = (data.projects ?? []) as PortfolioProject[];

    if (data.action === "review_resume") {
      const roadmap = (data.roadmap ?? null) as CareerRoadmap | null;
      if (mode === "live" && client) {
        try {
          const response = await client.models.generateContent({
            model: getGeminiModel(),
            contents: buildResumeReviewPrompt(
              { profile, skillGap, roadmap, projects },
              data.resumeText,
              data.targetRole
            ),
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  overallSummary: { type: Type.STRING },
                  strengths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  missingSkills: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  weakDescriptions: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  improvedBullets: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        original: { type: Type.STRING },
                        improved: { type: Type.STRING },
                        reason: { type: Type.STRING },
                      },
                      required: ["original", "improved", "reason"],
                    },
                  },
                },
                required: [
                  "overallSummary",
                  "strengths",
                  "missingSkills",
                  "weakDescriptions",
                  "improvedBullets",
                ],
              },
            },
          });

          const text = response.text;
          if (text) {
            const validated = resumeOutputSchema.safeParse(JSON.parse(text));
            if (validated.success) {
              const review: ResumeReviewResult = {
                targetRole: data.targetRole,
                ...validated.data,
                mode: "live",
                reviewedAt: new Date().toISOString(),
              };
              return NextResponse.json({ mode: "live", review });
            }
          }
        } catch (err) {
          const msg = sanitizeAIErrorReason(err);
          return NextResponse.json({
            mode: "demo",
            review: generateDemoResumeReview({
              profile,
              resumeText: data.resumeText,
              targetRole: data.targetRole,
              skillGap,
            }),
            notice: `Live Gemini resume review fell back (${msg}). Showing Demo Mode feedback.`,
          });
        }
      }

      return NextResponse.json({
        mode: "demo",
        review: generateDemoResumeReview({
          profile,
          resumeText: data.resumeText,
          targetRole: data.targetRole,
          skillGap,
        }),
        notice: "Running in Demo Mode (sample resume review).",
      });
    }

    if (data.action === "generate_question") {
      const assessment = (data.assessment ?? null) as CareerAssessment | null;
      if (mode === "live" && client) {
        try {
          const response = await client.models.generateContent({
            model: getGeminiModel(),
            contents: buildMockInterviewQuestionPrompt(
              { profile, assessment, skillGap, projects },
              data.targetRole,
              data.difficulty,
              data.questionType,
              data.previousQuestions ?? []
            ),
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                },
                required: ["question", "focusArea"],
              },
            },
          });

          const text = response.text;
          if (text) {
            const validated = questionOutputSchema.safeParse(JSON.parse(text));
            if (validated.success) {
              return NextResponse.json({
                mode: "live",
                ...validated.data,
              });
            }
          }
        } catch {
          // Fall back safely to demo question
        }
      }

      return NextResponse.json({
        mode: "demo",
        ...generateDemoInterviewQuestion({
          profile,
          targetRole: data.targetRole,
          difficulty: data.difficulty,
          questionType: data.questionType,
        }),
      });
    }

    // evaluate_answer
    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildMockInterviewEvalPrompt(
            { profile, skillGap, projects },
            data.targetRole,
            data.difficulty,
            data.question,
            data.studentAnswer
          ),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                clarityScore: { type: Type.NUMBER },
                correctnessScore: { type: Type.NUMBER },
                depthScore: { type: Type.NUMBER },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                improvements: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                suggestedAnswer: { type: Type.STRING },
              },
              required: [
                "clarityScore",
                "correctnessScore",
                "depthScore",
                "strengths",
                "improvements",
                "suggestedAnswer",
              ],
            },
          },
        });

        const text = response.text;
        if (text) {
          const validated = evalOutputSchema.safeParse(JSON.parse(text));
          if (validated.success) {
            const evaluation: MockInterviewEvaluation = {
              clarityScore: Math.round(validated.data.clarityScore),
              correctnessScore: Math.round(validated.data.correctnessScore),
              depthScore: Math.round(validated.data.depthScore),
              strengths: validated.data.strengths,
              improvements: validated.data.improvements,
              suggestedAnswer: validated.data.suggestedAnswer,
              disclaimer:
                "AI practice feedback only — scores do not represent an employer hiring assessment.",
            };
            return NextResponse.json({ mode: "live", evaluation });
          }
        }
      } catch {
        // Fall back safely to demo evaluation
      }
    }

    return NextResponse.json({
      mode: "demo",
      evaluation: generateDemoInterviewEval({
        targetRole: data.targetRole,
        studentAnswer: data.studentAnswer,
      }),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process resume or interview request." },
      { status: 500 }
    );
  }
}
