import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { profileSchema } from "@/services/ai/schemas";
import { buildLearningRecommendationsPrompt } from "@/services/ai/prompts";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoLearningRecommendations } from "@/services/ai/demoFallbacks";
import { parseSafeHttpUrl } from "@/lib/utils";
import type {
  CareerAssessment,
  CareerRoadmap,
  LearningResourceItem,
  PortfolioProject,
  PracticeActivityItem,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
  learningResources: z.array(z.unknown()).optional(),
  practiceActivities: z.array(z.unknown()).optional(),
  focusSkill: z.string().max(120).optional(),
  focusProjectId: z.string().max(120).optional(),
});

const learningOutputSchema = z.object({
  insufficientContext: z.boolean(),
  missingInformationPrompt: z.string().optional(),
  recommendations: z
    .array(
      z.object({
        title: z.string().min(3).max(160),
        skillCovered: z.string().min(1).max(100),
        description: z.string().min(5).max(400),
        format: z.enum([
          "Documentation",
          "Video",
          "Course",
          "Tutorial",
          "Practice",
        ]),
        difficulty: z.enum(["beginner", "intermediate", "advanced"]),
        estimatedMinutes: z.number().min(15).max(360),
        whyRecommended: z.string().min(5).max(320),
        sourceUrl: z.string().max(400).optional(),
        searchSuggestion: z.string().min(3).max(200),
        relatedRoadmapTaskId: z.string().max(120).optional(),
        relatedProjectId: z.string().max(120).optional(),
      })
    )
    .max(6),
});

function buildVerifiedUrlSet(skillGap: SkillGapAnalysis | null): Set<string> {
  const urls = new Set<string>();
  for (const item of skillGap?.items ?? []) {
    for (const res of item.resources ?? []) {
      const parsed = parseSafeHttpUrl(res.url);
      if (parsed.valid && parsed.normalized) {
        urls.add(parsed.normalized);
      }
    }
  }
  return urls;
}

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "learning");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid learning recommendation request payload.",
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
    const learningResources = (parsed.data.learningResources ??
      []) as LearningResourceItem[];
    const practiceActivities = (parsed.data.practiceActivities ??
      []) as PracticeActivityItem[];
    const focusSkill = parsed.data.focusSkill?.trim() || undefined;
    const focusProject = parsed.data.focusProjectId
      ? projects.find((p) => p.id === parsed.data.focusProjectId) ?? null
      : null;

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;
    if (!profile.careerGoal.trim() || totalSkills < 2) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt:
          "Please add at least 2 skills and select a target career goal in Profile & Discovery to receive personalized learning recommendations.",
        recommendations: [],
      });
    }

    const verifiedUrls = buildVerifiedUrlSet(skillGap);
    const validTaskIds = new Set(
      (roadmap?.phases ?? [])
        .flatMap((p) => p.weeks)
        .flatMap((w) => w.tasks)
        .map((t) => t.id)
    );
    const validProjectIds = new Set(projects.map((p) => p.id));

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildLearningRecommendationsPrompt(
            {
              profile,
              assessment,
              skillGap,
              roadmap,
              projects,
              learningResources,
              practiceActivities,
            },
            { focusSkill, focusProject }
          ),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                insufficientContext: { type: Type.BOOLEAN },
                missingInformationPrompt: { type: Type.STRING },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      skillCovered: { type: Type.STRING },
                      description: { type: Type.STRING },
                      format: {
                        type: Type.STRING,
                        enum: [
                          "Documentation",
                          "Video",
                          "Course",
                          "Tutorial",
                          "Practice",
                        ],
                      },
                      difficulty: {
                        type: Type.STRING,
                        enum: ["beginner", "intermediate", "advanced"],
                      },
                      estimatedMinutes: { type: Type.NUMBER },
                      whyRecommended: { type: Type.STRING },
                      sourceUrl: { type: Type.STRING },
                      searchSuggestion: { type: Type.STRING },
                      relatedRoadmapTaskId: { type: Type.STRING },
                      relatedProjectId: { type: Type.STRING },
                    },
                    required: [
                      "title",
                      "skillCovered",
                      "description",
                      "format",
                      "difficulty",
                      "estimatedMinutes",
                      "whyRecommended",
                      "searchSuggestion",
                    ],
                  },
                },
              },
              required: ["insufficientContext", "recommendations"],
            },
          },
        });

        const text = response.text;
        if (text) {
          const validated = learningOutputSchema.safeParse(JSON.parse(text));
          if (validated.success) {
            if (validated.data.insufficientContext) {
              return NextResponse.json({
                mode: "live",
                insufficientContext: true,
                missingInformationPrompt:
                  validated.data.missingInformationPrompt ??
                  "Add more skill and career context to generate personalized learning resources.",
                recommendations: [],
              });
            }

            const now = new Date().toISOString();
            const stamp = Date.now();
            const recommendations: LearningResourceItem[] =
              validated.data.recommendations.map((rec, idx) => {
                const urlCheck = parseSafeHttpUrl(rec.sourceUrl);
                const isVerified =
                  Boolean(urlCheck.valid && urlCheck.normalized) &&
                  verifiedUrls.has(urlCheck.normalized!);

                return {
                  id: `lr-live-${stamp}-${idx + 1}`,
                  title: rec.title,
                  skillCovered: rec.skillCovered,
                  description: rec.description,
                  format: rec.format,
                  difficulty: rec.difficulty,
                  estimatedMinutes: Math.round(rec.estimatedMinutes),
                  whyRecommended: rec.whyRecommended,
                  sourceUrl: isVerified ? urlCheck.normalized : undefined,
                  searchSuggestion: rec.searchSuggestion,
                  urlVerified: isVerified,
                  source: "ai",
                  status: "recommended",
                  loggedMinutes: 0,
                  relatedRoadmapTaskId:
                    rec.relatedRoadmapTaskId &&
                    validTaskIds.has(rec.relatedRoadmapTaskId)
                      ? rec.relatedRoadmapTaskId
                      : undefined,
                  relatedProjectId:
                    rec.relatedProjectId &&
                    validProjectIds.has(rec.relatedProjectId)
                      ? rec.relatedProjectId
                      : focusProject?.id,
                  mode: "live",
                  createdAt: now,
                  updatedAt: now,
                };
              });

            return NextResponse.json({
              mode: "live",
              insufficientContext: false,
              recommendations,
            });
          }
        }
      } catch (err) {
        const errMsg = sanitizeAIErrorReason(err);
        const fallback = generateDemoLearningRecommendations({
          profile,
          skillGap,
          roadmap,
          projects,
          learningResources,
          focusSkill,
          focusProject,
        });
        return NextResponse.json({
          mode: "demo",
          ...fallback,
          notice: `Live Gemini learning request fell back (${errMsg}). Showing Demo Mode sample recommendations.`,
        });
      }
    }

    const fallback = generateDemoLearningRecommendations({
      profile,
      skillGap,
      roadmap,
      projects,
      learningResources,
      focusSkill,
      focusProject,
    });

    return NextResponse.json({
      mode: "demo",
      ...fallback,
      notice:
        mode === "live"
          ? "Live Gemini response was incomplete. Showing Demo Mode sample recommendations."
          : "Running in Demo Mode (configure GEMINI_API_KEY in .env.local for live Gemini recommendations).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to generate learning recommendations." },
      { status: 500 }
    );
  }
}
