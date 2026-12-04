import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import {
  createGeminiClient,
  executeGeminiJson,
  getAIMode,
} from "@/services/ai/client";
import { profileSchema } from "@/services/ai/schemas";
import { buildCareerAssessmentPrompt } from "@/services/ai/prompts";
import {
  checkAIRateLimit,
  parseJsonBody,
  requireAuthenticatedUser,
} from "@/services/ai/requestGuard";
import type { CareerRecommendation, StudentProfile } from "@/types/career";

export async function POST(request: NextRequest) {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  const limited = checkAIRateLimit(request, "assess", authResult.email);
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody<{ profile?: unknown }>(request);
    if (!jsonResult.ok) return jsonResult.response;
    const body = jsonResult.data;
    const parsed = profileSchema.safeParse(body?.profile);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid student profile payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data;
    if (
      profile.interests.length === 0 ||
      (profile.technicalSkills.length === 0 && profile.softSkills.length === 0)
    ) {
      return NextResponse.json(
        {
          error:
            "Please add at least one interest and one skill in your profile before running AI Career Discovery.",
        },
        { status: 400 }
      );
    }

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode !== "live" || !client) {
      return NextResponse.json(
        {
          error:
            "Live Gemini AI is not configured. Add GEMINI_API_KEY in .env.local.",
        },
        { status: 503 }
      );
    }

    if (mode === "live" && client) {
      try {
        const json = await executeGeminiJson<{
          recommendations?: CareerRecommendation[];
        }>(client, buildCareerAssessmentPrompt(profile), {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  matchScore: { type: Type.NUMBER },
                  explanation: { type: Type.STRING },
                  requiredSkills: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  estimatedTimeline: { type: Type.STRING },
                  learningPathSummary: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "id",
                  "title",
                  "matchScore",
                  "explanation",
                  "requiredSkills",
                  "estimatedTimeline",
                  "learningPathSummary",
                ],
              },
            },
          },
          required: ["recommendations"],
        });

        if (
          json &&
          Array.isArray(json.recommendations) &&
          json.recommendations.length > 0
        ) {
          return NextResponse.json({
            mode: "live",
            recommendations: json.recommendations.slice(0, 3),
          });
        }
      } catch (err) {
        console.error("[AI assess] Gemini error:", err);
        return NextResponse.json(
          { error: "Live AI career discovery failed. Please try again." },
          { status: 502 }
        );
      }
    }

    return NextResponse.json(
      { error: "Live AI did not return career recommendations. Please try again." },
      { status: 502 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to process career assessment request." },
      { status: 500 }
    );
  }
}
