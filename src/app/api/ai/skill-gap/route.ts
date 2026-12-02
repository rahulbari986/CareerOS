import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  getAIMode,
  getGeminiModel,
} from "@/services/ai/client";
import { buildSkillGapPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoSkillGapAnalysis } from "@/services/ai/demoFallbacks";
import {
  computeSkillReadinessScore,
  computeSkillStatus,
  ratingToLevel,
} from "@/utils/metrics";
import type {
  CareerAssessment,
  CareerRoadmap,
  PortfolioProject,
  SkillGapAnalysis,
  SkillGapItem,
  StudentProfile,
} from "@/types/career";

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
});

interface RawGeminiSkill {
  skill: string;
  category: "technical" | "soft";
  currentProficiency: number;
  requiredProficiency: number;
  gapScore?: number;
  priority: "high" | "medium" | "low";
  reasonForImportance: string;
  recommendedLearningAction: string;
  resources?: {
    title: string;
    type: "Course" | "Docs" | "Practice" | "Video" | "Project";
    url: string;
    duration: string;
  }[];
}

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "skill-gap");
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid skill gap request payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data.profile;
    const assessment = (parsed.data.assessment ?? null) as CareerAssessment | null;
    const roadmap = (parsed.data.roadmap ?? null) as CareerRoadmap | null;
    const projects = (parsed.data.projects ?? []) as PortfolioProject[];

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;

    if (!profile.careerGoal.trim() || totalSkills < 2) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt: !profile.careerGoal.trim()
          ? "Please select or enter a Target Career Goal in Profile & Discovery before running Skill Gap Analysis."
          : "Please add at least 2 technical or soft skills in your profile so CareerOS can evaluate gaps without guessing your proficiency.",
        analysis: null,
      });
    }

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const response = await client.models.generateContent({
          model: getGeminiModel(),
          contents: buildSkillGapPrompt({
            profile,
            assessment,
            roadmap,
            projects,
          }),
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                insufficientContext: { type: Type.BOOLEAN },
                missingInformationPrompt: { type: Type.STRING },
                summary: { type: Type.STRING },
                skills: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      category: { type: Type.STRING, enum: ["technical", "soft"] },
                      currentProficiency: { type: Type.NUMBER },
                      requiredProficiency: { type: Type.NUMBER },
                      gapScore: { type: Type.NUMBER },
                      priority: { type: Type.STRING },
                      reasonForImportance: { type: Type.STRING },
                      recommendedLearningAction: { type: Type.STRING },
                      resources: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            type: { type: Type.STRING },
                            url: { type: Type.STRING },
                            duration: { type: Type.STRING },
                          },
                          required: ["title", "type", "url", "duration"],
                        },
                      },
                    },
                    required: [
                      "skill",
                      "category",
                      "currentProficiency",
                      "requiredProficiency",
                      "gapScore",
                      "priority",
                      "reasonForImportance",
                      "recommendedLearningAction",
                    ],
                  },
                },
              },
              required: ["insufficientContext", "summary", "skills"],
            },
          },
        });

        const text = response.text;
        if (text) {
          const json = JSON.parse(text) as {
            insufficientContext?: boolean;
            missingInformationPrompt?: string;
            summary?: string;
            skills?: RawGeminiSkill[];
          };

          if (json.insufficientContext) {
            return NextResponse.json({
              mode: "live",
              insufficientContext: true,
              missingInformationPrompt:
                json.missingInformationPrompt ||
                "Additional profile details are needed to perform an accurate gap analysis.",
              analysis: null,
            });
          }

          if (Array.isArray(json.skills) && json.skills.length > 0) {
            const items: SkillGapItem[] = json.skills.map((raw) => {
              const currentRating = Math.max(
                1,
                Math.min(5, Math.round(raw.currentProficiency || 1))
              );
              const requiredRating = Math.max(
                1,
                Math.min(5, Math.round(raw.requiredProficiency || 4))
              );
              const currentLevel = ratingToLevel(currentRating);
              const requiredLevel = ratingToLevel(requiredRating);
              const gapScore = Math.max(0, requiredRating - currentRating);
              const normalizedPriority =
                raw.priority === "high" ||
                raw.priority === "medium" ||
                raw.priority === "low"
                  ? raw.priority
                  : gapScore >= 2
                    ? "high"
                    : gapScore === 1
                      ? "medium"
                      : "low";

              const isProfileSoftSkill = profile.softSkills.some(
                (s) => s.name.toLowerCase() === raw.skill.toLowerCase()
              );
              const normalizedCategory: "technical" | "soft" =
                raw.category?.toLowerCase() === "soft" || isProfileSoftSkill
                  ? "soft"
                  : "technical";

              return {
                skill: raw.skill,
                category: normalizedCategory,
                currentLevel,
                requiredLevel,
                currentRating,
                requiredRating,
                gapScore,
                status: computeSkillStatus(currentLevel, requiredLevel),
                priority: normalizedPriority,
                reasonForImportance: raw.reasonForImportance,
                recommendedLearningAction: raw.recommendedLearningAction,
                resources: Array.isArray(raw.resources) ? raw.resources : [],
              };
            });

            const analysis: SkillGapAnalysis = {
              targetCareer: profile.careerGoal,
              readinessScore: computeSkillReadinessScore(items),
              summary:
                json.summary ||
                `Live Gemini analysis for ${profile.name} targeting ${profile.careerGoal}.`,
              items,
              insufficientContext: false,
              isOutdated: false,
              generatedAt: new Date().toISOString(),
              mode: "live",
            };

            return NextResponse.json({
              mode: "live",
              insufficientContext: false,
              analysis,
            });
          }
        }
      } catch (err) {
        const message = sanitizeAIErrorReason(err);
        const fallback = generateDemoSkillGapAnalysis(profile, assessment);
        return NextResponse.json({
          mode: "demo",
          insufficientContext: false,
          analysis: fallback,
          notice: `Live Gemini request failed (${message}). Showing clearly labelled Demo Mode sample analysis instead.`,
        });
      }
    }

    const fallback = generateDemoSkillGapAnalysis(profile, assessment);
    return NextResponse.json({
      mode: "demo",
      insufficientContext: false,
      analysis: fallback,
      notice:
        mode === "live"
          ? "Live Gemini call did not return structured skills. Showing Demo Mode sample analysis."
          : "Running in Demo Mode (configure GEMINI_API_KEY in .env.local for live Gemini analysis).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process skill gap analysis request." },
      { status: 500 }
    );
  }
}
