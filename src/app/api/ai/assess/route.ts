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
} from "@/services/ai/requestGuard";
import { generateDemoCareerRecommendations } from "@/services/ai/demoFallbacks";
import type { CareerRecommendation, StudentProfile } from "@/types/career";

export async function POST(request: NextRequest) {
  const limited = checkAIRateLimit(request, "assess");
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
    const mode = getAIMode();
    const client = createGeminiClient();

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
      } catch {
        // Fall back safely to demo recommendations if Gemini request fails
      }
    }

    const recommendations = generateDemoCareerRecommendations(profile);
    return NextResponse.json({
      mode: "demo",
      recommendations,
      notice:
        mode === "live"
          ? "Live Gemini call fell back to sample recommendations."
          : "Running in Demo Mode (configure GEMINI_API_KEY for live Gemini synthesis).",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process career assessment request." },
      { status: 500 }
    );
  }
}
