import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import { z } from "zod";
import {
  createGeminiClient,
  executeGeminiJson,
  getAIMode,
} from "@/services/ai/client";
import { buildOpportunityFitPrompt } from "@/services/ai/prompts";
import { profileSchema } from "@/services/ai/schemas";
import {
  checkAIRateLimit,
  parseJsonBody,
  requireAuthenticatedUser,
  sanitizeAIErrorReason,
} from "@/services/ai/requestGuard";
import { generateDemoOpportunityFit } from "@/services/ai/demoFallbacks";
import type {
  CareerAssessment,
  CareerRoadmap,
  OpportunityFitAnalysis,
  OpportunityItem,
  PortfolioProject,
  SkillGapAnalysis,
  StudentProfile,
} from "@/types/career";

const opportunitySchema = z.object({
  id: z.string().min(1),
  category: z.enum([
    "internship",
    "job",
    "hackathon",
    "buildathon",
    "ideathon",
    "scholarship",
    "competition",
    "workshop",
    "scholarship_workshop",
  ]),
  title: z.string().min(2).max(160),
  organization: z.string().min(1).max(120),
  description: z.string().max(1000).optional(),
  eligibility: z.string().max(400),
  location: z.string().max(120),
  deadline: z.string().max(120),
  applyUrl: z.string().max(400),
  source: z.enum(["sample", "user"]).optional(),
  isSampleData: z.boolean(),
  tags: z.array(z.string().max(60)).max(15),
});

const requestSchema = z.object({
  profile: profileSchema,
  assessment: z.unknown().nullable().optional(),
  skillGap: z.unknown().nullable().optional(),
  roadmap: z.unknown().nullable().optional(),
  projects: z.array(z.unknown()).optional(),
  opportunity: opportunitySchema,
});

const fitOutputSchema = z.object({
  fitScore: z.number().min(0).max(100),
  matchingSkills: z.array(z.string().min(1).max(140)).max(10),
  missingSkills: z.array(z.string().min(1).max(140)).max(10),
  eligibilityConcerns: z.array(z.string().min(1).max(250)).max(8),
  assessmentReasons: z.array(z.string().min(3).max(300)).min(1).max(6),
  recommendedPrepSteps: z.array(z.string().min(3).max(250)).min(1).max(6),
});

export async function POST(request: NextRequest) {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.ok) return authResult.response;

  const limited = checkAIRateLimit(request, "opportunity-fit", authResult.email);
  if (limited) return limited;

  try {
    const jsonResult = await parseJsonBody(request);
    if (!jsonResult.ok) return jsonResult.response;
    const parsed = requestSchema.safeParse(jsonResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid opportunity fit evaluation payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const profile: StudentProfile = parsed.data.profile;
    const opportunity: OpportunityItem = parsed.data.opportunity;
    const assessment = (parsed.data.assessment ?? null) as CareerAssessment | null;
    const skillGap = (parsed.data.skillGap ?? null) as SkillGapAnalysis | null;
    const roadmap = (parsed.data.roadmap ?? null) as CareerRoadmap | null;
    const projects = (parsed.data.projects ?? []) as PortfolioProject[];

    const totalSkills =
      profile.technicalSkills.length + profile.softSkills.length;
    if (totalSkills < 2 || !profile.careerGoal.trim()) {
      return NextResponse.json({
        mode: getAIMode(),
        insufficientContext: true,
        missingInformationPrompt:
          "Please add at least 2 skills and a target career goal in your profile so CareerOS can evaluate opportunity fit accurately.",
        fit: null,
      });
    }

    const mode = getAIMode();
    const client = createGeminiClient();

    if (mode === "live" && client) {
      try {
        const rawJson = await executeGeminiJson<unknown>(
          client,
          buildOpportunityFitPrompt(
            { profile, assessment, skillGap, roadmap, projects },
            opportunity
          ),
          {
            type: Type.OBJECT,
            properties: {
              fitScore: { type: Type.NUMBER },
              matchingSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              missingSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              eligibilityConcerns: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              assessmentReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedPrepSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "fitScore",
              "matchingSkills",
              "missingSkills",
              "eligibilityConcerns",
              "assessmentReasons",
              "recommendedPrepSteps",
            ],
          }
        );

        if (rawJson) {
          const validated = fitOutputSchema.safeParse(rawJson);
          if (validated.success) {
            const concerns = [...validated.data.eligibilityConcerns];
            if (
              !opportunity.eligibility.trim() &&
              !concerns.some((c) => c.toLowerCase().includes("eligibility"))
            ) {
              concerns.unshift(
                "Eligibility information is missing on this listing — verify requirements directly before applying."
              );
            }

            const fit: OpportunityFitAnalysis = {
              fitScore: Math.round(validated.data.fitScore),
              matchingSkills: validated.data.matchingSkills,
              missingSkills: validated.data.missingSkills,
              eligibilityConcerns: concerns,
              assessmentReasons: validated.data.assessmentReasons,
              recommendedPrepSteps: validated.data.recommendedPrepSteps,
              mode: "live",
              evaluatedAt: new Date().toISOString(),
            };

            return NextResponse.json({
              mode: "live",
              insufficientContext: false,
              fit,
            });
          }
        }
      } catch (err) {
        const message = sanitizeAIErrorReason(err);
        return NextResponse.json({
          mode: "demo",
          insufficientContext: false,
          fit: generateDemoOpportunityFit({ profile, skillGap, opportunity }),
          notice: `Fit evaluation fell back (${message}). Computed using local skill matrix rules.`,
        });
      }
    }

    return NextResponse.json({
      mode: "demo",
      insufficientContext: false,
      fit: generateDemoOpportunityFit({ profile, skillGap, opportunity }),
      notice:
        mode === "live"
          ? "AI fit response was incomplete. Computed using local skill matrix rules."
          : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to evaluate opportunity fit." },
      { status: 500 }
    );
  }
}
