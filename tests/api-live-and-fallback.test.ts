import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createDemoState } from "@/services/storage/demoData";

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mockAuth,
}));

import * as aiClient from "@/services/ai/client";
import { POST as assessPost } from "@/app/api/ai/assess/route";
import { POST as chatPost } from "@/app/api/ai/chat/route";
import { POST as learningPost } from "@/app/api/ai/learning/route";
import { POST as oppFitPost } from "@/app/api/ai/opportunity-fit/route";
import { POST as practicePost } from "@/app/api/ai/practice/route";
import { POST as projectsPost } from "@/app/api/ai/projects/route";
import { POST as resumePost } from "@/app/api/ai/resume/route";
import { POST as roadmapPost } from "@/app/api/ai/roadmap/route";
import { POST as skillGapPost } from "@/app/api/ai/skill-gap/route";
import { POST as weeklyPlanPost } from "@/app/api/ai/weekly-plan/route";

function makeReq(path: string, payload: unknown, ip: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(payload),
  });
}

describe("Live Gemini execution, schema repair & sanitized fallback", () => {
  beforeEach(() => {
    mockAuth.mockResolvedValue({
      user: { email: "student@gmail.com", name: "Test Student" },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns mode='live' on valid structured Gemini JSON output", async () => {
    const demo = createDemoState();
    vi.spyOn(aiClient, "getAIMode").mockReturnValue("live");
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            recommendations: [
              {
                id: "rec-live-1",
                title: "AI Systems Engineer",
                matchScore: 91,
                explanation: "Matches TypeScript and Next.js background.",
                requiredSkills: ["TypeScript", "Next.js", "LLM Eval"],
                estimatedTimeline: "3 months",
                learningPathSummary: ["Phase 1 Foundations", "Phase 2 Build"],
              },
            ],
          }),
        }),
      },
    } as never);

    const res = await assessPost(
      makeReq("/api/ai/assess", { profile: demo.profile }, "203.0.113.11")
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { mode: string; recommendations: { id: string }[] };
    expect(json.mode).toBe("live");
    expect(json.recommendations[0]?.id).toBe("rec-live-1");
  });

  it("filters hallucinated projectId/opportunityId proposedActions in live /api/ai/chat", async () => {
    const demo = createDemoState();
    const realProjectId = demo.projects[0]!.id;
    vi.spyOn(aiClient, "getAIMode").mockReturnValue("live");
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            reply: "Updated guidance grounded in your active projects.",
            suggestedActions: [{ label: "Open Projects", route: "/projects" }],
            proposedActions: [
              {
                type: "update_project_status",
                title: "Mark valid project complete",
                summary: "Updates existing project",
                targetRoute: "/projects",
                projectId: realProjectId,
                projectStatus: "completed",
              },
              {
                type: "update_project_status",
                title: "Hallucinated project",
                summary: "Does not exist",
                targetRoute: "/projects",
                projectId: "non-existent-proj-999",
                projectStatus: "completed",
              },
            ],
          }),
        }),
      },
    } as never);

    const res = await chatPost(
      makeReq(
        "/api/ai/chat",
        {
          profile: demo.profile,
          projects: demo.projects,
          opportunities: demo.opportunities,
          message: "Mark my active project complete",
        },
        "203.0.113.12"
      )
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      mode: string;
      proposedActions: { payload: { projectId: string } }[];
    };
    expect(json.mode).toBe("live");
    expect(json.proposedActions.length).toBe(1);
    expect(json.proposedActions[0]?.payload.projectId).toBe(realProjectId);
  });

  it("sanitizes upstream Gemini quota errors and falls back safely without leaking secrets", async () => {
    const demo = createDemoState();
    vi.spyOn(aiClient, "getAIMode").mockReturnValue("live");
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi
          .fn()
          .mockRejectedValue(
            new Error("429 quota exceeded for key AIzaFakeLeakTest999")
          ),
      },
    } as never);

    const res = await chatPost(
      makeReq(
        "/api/ai/chat",
        { profile: demo.profile, message: "Help plan my week" },
        "203.0.113.13"
      )
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { mode: string; notice: string };
    expect(json.mode).toBe("demo");
    expect(json.notice).not.toContain("AIzaFakeLeakTest999");
    expect(json.notice).toContain("quota");
  });

  it("retries /api/ai/roadmap once on malformed output before Demo fallback", async () => {
    const demo = createDemoState();
    const generateMock = vi
      .fn()
      .mockResolvedValue({ text: "{not-valid-roadmap-json" });

    vi.spyOn(aiClient, "getAIMode").mockReturnValue("live");
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: { generateContent: generateMock },
    } as never);

    const res = await roadmapPost(
      makeReq("/api/ai/roadmap", { profile: demo.profile }, "203.0.113.14")
    );
    expect(res.status).toBe(200);
    expect(generateMock).toHaveBeenCalledTimes(2);
    const json = (await res.json()) as { mode: string; roadmap: unknown };
    expect(json.mode).toBe("demo");
    expect(json.roadmap).toBeTruthy();
  });

  it("handles live structured output & safe error fallbacks across skill-gap, projects, learning, opportunity-fit, weekly-plan, practice & resume", async () => {
    const demo = createDemoState();
    vi.spyOn(aiClient, "getAIMode").mockReturnValue("live");

    // 1. Live skill-gap
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            insufficientContext: false,
            summary: "Live gap summary",
            skills: [
              {
                skill: "TypeScript",
                category: "technical",
                currentProficiency: 4,
                requiredProficiency: 5,
                gapScore: 1,
                priority: "medium",
                reasonForImportance: "Strong typing for SaaS apps",
                recommendedLearningAction: "Master advanced generics",
                resources: [
                  {
                    title: "TS Docs",
                    type: "Documentation",
                    url: "https://www.typescriptlang.org/docs/",
                    duration: "45 min",
                  },
                ],
              },
            ],
          }),
        }),
      },
    } as never);
    const gapLive = await skillGapPost(
      makeReq("/api/ai/skill-gap", { profile: demo.profile }, "203.0.113.21")
    );
    expect(((await gapLive.json()) as { mode: string }).mode).toBe("live");

    // 2. Live projects
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            insufficientContext: false,
            projects: [
              {
                title: "Distributed Task Queue",
                problemStatement: "Build reliable background job processing.",
                realWorldUseCase: "Async email & webhook delivery worker",
                careerMatchReason: "Directly practices TypeScript and backend design.",
                difficulty: "intermediate",
                estimatedDuration: "2 weeks",
                techStack: ["TypeScript", "Redis"],
                skillsPracticed: ["TypeScript", "API Design"],
                features: ["Retries", "Dead-letter queue"],
                implementationSteps: ["Design queue schema", "Implement worker"],
                milestones: [
                  { title: "Core Queue", tasks: ["Enqueue API", "Worker loop"] },
                  { title: "Observability", tasks: ["Retry metrics", "Dead-letter UI"] },
                ],
                expectedOutcome: "Production-grade job runner",
                githubSuggestions: ["Include latency benchmarks"],
              },
            ],
          }),
        }),
      },
    } as never);
    const projLive = await projectsPost(
      makeReq("/api/ai/projects", { profile: demo.profile }, "203.0.113.22")
    );
    expect(((await projLive.json()) as { mode: string }).mode).toBe("live");

    // 3. Live learning
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            insufficientContext: false,
            recommendations: [
              {
                title: "TypeScript Strict Mode Deep Dive",
                skillCovered: "TypeScript",
                description: "Learn discriminated unions and schema inference.",
                format: "Documentation",
                difficulty: "intermediate",
                estimatedMinutes: 45,
                whyRecommended: "Addresses remaining TypeScript gap.",
                searchSuggestion: "typescriptlang handbook narrowing",
              },
            ],
          }),
        }),
      },
    } as never);
    const learnLive = await learningPost(
      makeReq("/api/ai/learning", { profile: demo.profile }, "203.0.113.23")
    );
    expect(((await learnLive.json()) as { mode: string }).mode).toBe("live");

    // 4. Live opportunity-fit (including missing eligibility concern guard)
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            fitScore: 84,
            matchingSkills: ["TypeScript"],
            missingSkills: ["Docker"],
            eligibilityConcerns: [],
            assessmentReasons: ["Strong frontend alignment."],
            recommendedPrepSteps: ["Ship one backend service"],
          }),
        }),
      },
    } as never);
    const fitLive = await oppFitPost(
      makeReq(
        "/api/ai/opportunity-fit",
        {
          profile: demo.profile,
          opportunity: { ...demo.opportunities[0]!, eligibility: "" },
        },
        "203.0.113.24"
      )
    );
    const fitJson = (await fitLive.json()) as {
      mode: string;
      fit: { eligibilityConcerns: string[] };
    };
    expect(fitJson.mode).toBe("live");
    expect(fitJson.fit.eligibilityConcerns.length).toBeGreaterThan(0);

    // 5. Live weekly-plan & fallback check on thrown network error
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            insufficientContext: false,
            weeklyObjective: "Close SQL gap and finish API milestone",
            actions: [
              {
                title: "Complete SQL indexing drill",
                description: "Practice composite indexes on sample queries.",
                estimatedMinutes: 60,
                priority: "high",
                relatedSkillOrProject: "PostgreSQL",
                expectedOutcome: "Write optimized query plans",
              },
            ],
          }),
        }),
      },
    } as never);
    const wpLive = await weeklyPlanPost(
      makeReq("/api/ai/weekly-plan", { profile: demo.profile }, "203.0.113.25")
    );
    expect(((await wpLive.json()) as { mode: string }).mode).toBe("live");

    // 6. Live practice & resume error fallback
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error("ECONNRESET timeout")),
      },
    } as never);
    const practiceErr = await practicePost(
      makeReq(
        "/api/ai/practice",
        {
          action: "generate",
          profile: demo.profile,
          skill: "TypeScript",
          proficiency: 70,
          activityType: "coding_challenge",
          difficulty: "intermediate",
        },
        "203.0.113.26"
      )
    );
    expect(((await practiceErr.json()) as { mode: string }).mode).toBe("demo");

    const resumeErr = await resumePost(
      makeReq(
        "/api/ai/resume",
        {
          action: "review_resume",
          profile: demo.profile,
          targetRole: "AI Full-Stack Engineer",
          resumeText: "Developed REST APIs and Next.js interfaces using TypeScript cleanly.",
        },
        "203.0.113.27"
      )
    );
    expect(((await resumeErr.json()) as { mode: string }).mode).toBe("demo");

    // 7. Live practice (generate + evaluate), live resume (review + mock question + mock eval) & malformed JSON fallback
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            title: "Type-Safe API Handler",
            prompt: "Validate incoming payload and handle malformed JSON.",
            hints: ["Use Zod safeParse"],
            durationMinutes: 20,
          }),
        }),
      },
    } as never);
    const practiceGenLive = await practicePost(
      makeReq(
        "/api/ai/practice",
        {
          action: "generate",
          profile: demo.profile,
          skill: "TypeScript",
          proficiency: 70,
          activityType: "coding_challenge",
          difficulty: "intermediate",
        },
        "203.0.113.28"
      )
    );
    expect(((await practiceGenLive.json()) as { mode: string }).mode).toBe("live");

    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            scorePercent: 88,
            passed: true,
            evaluationSummary: "Solid input validation.",
            explanation: "Correctly rejects malformed bodies.",
            correctApproach: "Check payload byte length and parse safely.",
            areasForImprovement: ["Log structured metrics"],
            recommendedNextExercise: "Add rate limiting tests",
            suggestedProficiency: 95,
          }),
        }),
      },
    } as never);
    const practiceEvalLive = await practicePost(
      makeReq(
        "/api/ai/practice",
        {
          action: "evaluate",
          profile: demo.profile,
          skill: "TypeScript",
          proficiency: 70,
          activityType: "coding_challenge",
          difficulty: "intermediate",
          title: "Type-Safe API Handler",
          prompt: "Validate JSON",
          studentAnswer: "Use Zod safeParse and handle errors with 400 status.",
        },
        "203.0.113.29"
      )
    );
    const evalLiveJson = (await practiceEvalLive.json()) as {
      mode: string;
      evaluation: { suggestedProficiency?: number; proficiencyConfirmed: boolean };
    };
    expect(evalLiveJson.mode).toBe("live");
    // Proficiency suggestion must remain bounded (+10 max) and require user confirmation
    expect(evalLiveJson.evaluation.suggestedProficiency).toBeLessThanOrEqual(80);
    expect(evalLiveJson.evaluation.proficiencyConfirmed).toBe(false);

    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            clarityScore: 4,
            correctnessScore: 5,
            depthScore: 4,
            strengths: ["Clear architectural framing"],
            improvements: ["Quantify p95 latency"],
            suggestedAnswer: "Explain request coalescing and caching.",
          }),
        }),
      },
    } as never);
    const interviewEvalLive = await resumePost(
      makeReq(
        "/api/ai/resume",
        {
          action: "evaluate_answer",
          profile: demo.profile,
          targetRole: "Backend Engineer",
          difficulty: "intermediate",
          question: "How do you prevent cascading failures?",
          studentAnswer: "Use timeouts, bounded retries with jitter, and circuit breakers.",
        },
        "203.0.113.30"
      )
    );
    expect(((await interviewEvalLive.json()) as { mode: string }).mode).toBe("live");

    // Malformed Gemini JSON falls back to Demo cleanly without 500
    vi.spyOn(aiClient, "createGeminiClient").mockReturnValue({
      models: {
        generateContent: vi.fn().mockResolvedValue({ text: "{broken-json" }),
      },
    } as never);
    const malformedResume = await resumePost(
      makeReq(
        "/api/ai/resume",
        {
          action: "review_resume",
          profile: demo.profile,
          targetRole: "AI Full-Stack Engineer",
          resumeText: "Built production APIs and React dashboards with automated testing.",
        },
        "203.0.113.31"
      )
    );
    expect(malformedResume.status).toBe(200);
    expect(((await malformedResume.json()) as { mode: string }).mode).toBe("demo");
  });
});
