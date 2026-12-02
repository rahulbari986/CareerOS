import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { profileSchema } from "@/services/ai/schemas";
import {
  buildPracticeEvaluationPrompt,
  buildPracticeGenerationPrompt,
} from "@/services/ai/prompts";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import {
  generateDemoPracticeActivity,
  generateDemoPracticeEvaluation,
} from "@/services/ai/demoFallbacks";
import type {
  CareerRoadmap,
  LearningResourceItem,
  PortfolioProject,
  PracticeActivityItem,
  PracticeEvaluation,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    profile: profileSchema,
    skillGap: z.unknown().nullable().optional(),
    roadmap: z.unknown().nullable().optional(),
    projects: z.array(z.unknown()).optional(),
    learningResources: z.array(z.unknown()).optional(),
    practiceActivities: z.array(z.unknown()).optional(),
    skill: z.string().min(1).max(120),
    proficiency: z.number().min(0).max(100),
    activityType: z.enum([
      "topic_exercise",
      "coding_challenge",
      "concept_question",
      "short_assessment",
      "project_task",
    ]),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    relatedProjectId: z.string().max(120).optional(),
    relatedRoadmapTaskId: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("evaluate"),
    profile: profileSchema,
    skillGap: z.unknown().nullable().optional(),
    projects: z.array(z.unknown()).optional(),
    learningResources: z.array(z.unknown()).optional(),
    practiceActivities: z.array(z.unknown()).optional(),
    title: z.string().min(2).max(160),
    skill: z.string().min(1).max(120),
    proficiency: z.number().min(0).max(100),
    activityType: z.enum([
      "topic_exercise",
      "coding_challenge",
      "concept_question",
      "short_assessment",
      "project_task",
    ]),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]),
    prompt: z.string().min(5).max(2000),
    studentAnswer: z.string().min(5).max(6000),
  }),
]);

const generateOutputSchema = z.object({
  title: z.string().min(4).max(160),
  prompt: z.string().min(15).max(2000),
  hints: z.array(z.string().min(4).max(260)).min(1).max(3),
  durationMinutes: z.number().min(5).max(60),
});

const evaluateOutputSchema = z.object({
  scorePercent: z.number().min(0).max(100),
  passed: z.boolean(),
  evaluationSummary: z.string().min(5).max(400),
  explanation: z.string().min(5).max(800),
  correctApproach: z.string().min(5).max(1000),
  areasForImprovement: z.array(z.string().min(4).max(280)).min(1).max(4),
  recommendedNextExercise: z.string().min(5).max(300),
  suggestedProficiency: z.number().min(0).max(100).optional(),
});

const PRACTICE_DISCLAIMER =
  "AI practice evaluation is for skill-building feedback only and is not equivalent to an official certification or employer assessment.";

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "practice");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid practice studio request payload.",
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
    const learningResources = (data.learningResources ??
      []) as LearningResourceItem[];
    const practiceActivities = (data.practiceActivities ??
      []) as PracticeActivityItem[];

    if (data.action === "generate") {
      const roadmap = (data.roadmap ?? null) as CareerRoadmap | null;
      const relatedProject = data.relatedProjectId
        ? projects.find((p) => p.id === data.relatedProjectId) ?? null
        : null;
      const roadmapTaskTitle = data.relatedRoadmapTaskId
        ? (roadmap?.phases ?? [])
            .flatMap((p) => p.weeks)
            .flatMap((w) => w.tasks)
            .find((t) => t.id === data.relatedRoadmapTaskId)?.title
        : undefined;

      if (mode === "live" && client) {
        try {
          const response = await client.models.generateContent({
            model: getGeminiModel(),
            contents: buildPracticeGenerationPrompt(
              {
                profile,
                skillGap,
                roadmap,
                projects,
                learningResources,
                practiceActivities,
              },
              {
                skill: data.skill,
                proficiency: data.proficiency,
                activityType: data.activityType,
                difficulty: data.difficulty,
                project: relatedProject,
                roadmapTaskTitle,
              }
            ),
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  hints: { type: Type.ARRAY, items: { type: Type.STRING } },
                  durationMinutes: { type: Type.NUMBER },
                },
                required: ["title", "prompt", "hints", "durationMinutes"],
              },
            },
          });

          const text = response.text;
          if (text) {
            const validated = generateOutputSchema.safeParse(JSON.parse(text));
            if (validated.success) {
              return NextResponse.json({
                mode: "live",
                activity: validated.data,
              });
            }
          }
        } catch (err) {
          const errMsg = sanitizeAIErrorReason(err);
          const fallback = generateDemoPracticeActivity({
            skill: data.skill,
            proficiency: data.proficiency,
            activityType: data.activityType,
            difficulty: data.difficulty,
            projectTitle: relatedProject?.title,
          });
          return NextResponse.json({
            mode: "demo",
            activity: fallback,
            notice: `Live Gemini practice generation fell back (${errMsg}). Showing Demo Mode sample activity.`,
          });
        }
      }

      const fallback = generateDemoPracticeActivity({
        skill: data.skill,
        proficiency: data.proficiency,
        activityType: data.activityType,
        difficulty: data.difficulty,
        projectTitle: relatedProject?.title,
      });

      return NextResponse.json({
        mode: "demo",
        activity: fallback,
        notice:
          mode === "live"
            ? "Live Gemini activity returned incomplete output. Showing Demo Mode exercise."
            : undefined,
      });
    }

    // action === "evaluate"
    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildPracticeEvaluationPrompt(
            {
              profile,
              skillGap,
              projects,
              learningResources,
              practiceActivities,
            },
            {
              title: data.title,
              skill: data.skill,
              activityType: data.activityType,
              difficulty: data.difficulty,
              prompt: data.prompt,
              studentAnswer: data.studentAnswer,
            }
          ),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                scorePercent: { type: Type.NUMBER },
                passed: { type: Type.BOOLEAN },
                evaluationSummary: { type: Type.STRING },
                explanation: { type: Type.STRING },
                correctApproach: { type: Type.STRING },
                areasForImprovement: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedNextExercise: { type: Type.STRING },
                suggestedProficiency: { type: Type.NUMBER },
              },
              required: [
                "scorePercent",
                "passed",
                "evaluationSummary",
                "explanation",
                "correctApproach",
                "areasForImprovement",
                "recommendedNextExercise",
              ],
            },
          },
        });

        const text = response.text;
        if (text) {
          const validated = evaluateOutputSchema.safeParse(JSON.parse(text));
          if (validated.success) {
            const boundedSuggestion =
              validated.data.passed &&
              typeof validated.data.suggestedProficiency === "number"
                ? Math.min(
                    100,
                    Math.max(
                      data.proficiency,
                      Math.min(
                        data.proficiency + 10,
                        Math.round(validated.data.suggestedProficiency)
                      )
                    )
                  )
                : undefined;

            const evaluation: PracticeEvaluation = {
              scorePercent: Math.round(validated.data.scorePercent),
              passed: validated.data.passed,
              evaluationSummary: validated.data.evaluationSummary,
              explanation: validated.data.explanation,
              correctApproach: validated.data.correctApproach,
              areasForImprovement: validated.data.areasForImprovement,
              recommendedNextExercise: validated.data.recommendedNextExercise,
              suggestedProficiency: boundedSuggestion,
              proficiencyConfirmed: false,
              disclaimer: PRACTICE_DISCLAIMER,
            };

            return NextResponse.json({
              mode: "live",
              evaluation,
            });
          }
        }
      } catch (err) {
        const errMsg = sanitizeAIErrorReason(err);
        const fallbackEval = generateDemoPracticeEvaluation({
          skill: data.skill,
          proficiency: data.proficiency,
          studentAnswer: data.studentAnswer,
        });
        return NextResponse.json({
          mode: "demo",
          evaluation: fallbackEval,
          notice: `Live Gemini evaluation fell back (${errMsg}). Showing Demo Mode sample feedback.`,
        });
      }
    }

    const fallbackEval = generateDemoPracticeEvaluation({
      skill: data.skill,
      proficiency: data.proficiency,
      studentAnswer: data.studentAnswer,
    });

    return NextResponse.json({
      mode: "demo",
      evaluation: fallbackEval,
      notice:
        mode === "live"
          ? "Live Gemini evaluation returned incomplete output. Showing Demo Mode feedback."
          : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process practice activity request." },
      { status: 500 }
    );
  }
}
