import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createDemoState } from "@/services/storage/demoData";

const { mockAuth } = vi.hoisted(() => ({
  mockAuth: vi.fn(),
}));

vi.mock("@/auth", () => ({
  auth: mockAuth,
}));

import { GET as statusGet } from "@/app/api/ai/status/route";
import { GET as workspaceGet, PUT as workspacePut, DELETE as workspaceDelete } from "@/app/api/workspace/route";
import { POST as assessPost } from "@/app/api/ai/assess/route";
import { POST as skillGapPost } from "@/app/api/ai/skill-gap/route";
import { POST as roadmapPost } from "@/app/api/ai/roadmap/route";
import { POST as projectsPost } from "@/app/api/ai/projects/route";
import { POST as learningPost } from "@/app/api/ai/learning/route";
import { POST as practicePost } from "@/app/api/ai/practice/route";
import { POST as oppFitPost } from "@/app/api/ai/opportunity-fit/route";
import { POST as chatPost } from "@/app/api/ai/chat/route";
import { POST as weeklyPlanPost } from "@/app/api/ai/weekly-plan/route";
import { POST as resumePost } from "@/app/api/ai/resume/route";

function makeReq(path: string, body: string, ip: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body,
  });
}

describe("AI API route integration & negative handling (Demo Mode)", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeAll(() => {
    delete process.env.GEMINI_API_KEY;
  });

  beforeEach(() => {
    mockAuth.mockResolvedValue({
      user: { email: "student@gmail.com", name: "Test Student" },
    });
  });

  afterAll(() => {
    if (originalKey !== undefined) {
      process.env.GEMINI_API_KEY = originalKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  });

  it("rejects unauthenticated requests with 401 on workspace and AI routes", async () => {
    mockAuth.mockResolvedValue(null);

    expect((await workspaceGet()).status).toBe(401);
    expect(
      (
        await workspacePut(
          new Request("http://localhost/api/workspace", {
            method: "PUT",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(401);
    expect((await workspaceDelete()).status).toBe(401);
    expect(
      (
        await assessPost(
          makeReq("/api/ai/assess", JSON.stringify({ profile: {} }), "198.51.100.2")
        )
      ).status
    ).toBe(401);
  });

  it("reports Demo Mode cleanly when GEMINI_API_KEY is absent", async () => {
    const res = await statusGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { mode: string; liveAiAvailable: boolean };
    expect(json.mode).toBe("demo");
    expect(json.liveAiAvailable).toBe(false);
  });

  it("rejects malformed JSON and invalid Zod schemas cleanly with 400", async () => {
    const handlers = [
      ["/api/ai/assess", assessPost],
      ["/api/ai/skill-gap", skillGapPost],
      ["/api/ai/roadmap", roadmapPost],
      ["/api/ai/projects", projectsPost],
      ["/api/ai/learning", learningPost],
      ["/api/ai/practice", practicePost],
      ["/api/ai/opportunity-fit", oppFitPost],
      ["/api/ai/chat", chatPost],
      ["/api/ai/weekly-plan", weeklyPlanPost],
      ["/api/ai/resume", resumePost],
    ] as const;

    for (let i = 0; i < handlers.length; i++) {
      const [path, handler] = handlers[i]!;
      const malformed = await handler(makeReq(path, "{invalid", `198.51.100.${i + 1}`));
      expect(malformed.status).toBe(400);

      const invalidSchema = await handler(
        makeReq(path, JSON.stringify({ invalidField: true }), `198.51.100.${i + 40}`)
      );
      expect(invalidSchema.status).toBe(400);
    }
  });

  it("returns Demo Mode recommendations across the complete student journey", async () => {
    const demo = createDemoState();

    const assessRes = await assessPost(
      makeReq("/api/ai/assess", JSON.stringify({ profile: demo.profile }), "198.51.100.81")
    );
    expect(assessRes.status).toBe(200);
    const assessJson = (await assessRes.json()) as {
      mode: string;
      recommendations: unknown[];
    };
    expect(assessJson.mode).toBe("demo");
    expect(assessJson.recommendations.length).toBe(3);

    const gapRes = await skillGapPost(
      makeReq(
        "/api/ai/skill-gap",
        JSON.stringify({ profile: demo.profile, assessment: demo.assessment }),
        "198.51.100.82"
      )
    );
    expect(gapRes.status).toBe(200);
    const gapJson = (await gapRes.json()) as { mode: string; insufficientContext: boolean };
    expect(gapJson.mode).toBe("demo");
    expect(gapJson.insufficientContext).toBe(false);

    const roadmapRes = await roadmapPost(
      makeReq(
        "/api/ai/roadmap",
        JSON.stringify({
          profile: demo.profile,
          skillGap: demo.skillGap,
          roadmap: demo.roadmap,
        }),
        "198.51.100.83"
      )
    );
    expect(roadmapRes.status).toBe(200);

    const projRes = await projectsPost(
      makeReq(
        "/api/ai/projects",
        JSON.stringify({ profile: demo.profile, skillGap: demo.skillGap }),
        "198.51.100.84"
      )
    );
    expect(projRes.status).toBe(200);

    const learnRes = await learningPost(
      makeReq(
        "/api/ai/learning",
        JSON.stringify({ profile: demo.profile, skillGap: demo.skillGap }),
        "198.51.100.85"
      )
    );
    expect(learnRes.status).toBe(200);

    const practiceRes = await practicePost(
      makeReq(
        "/api/ai/practice",
        JSON.stringify({
          action: "generate",
          profile: demo.profile,
          skill: "TypeScript",
          proficiency: 75,
          activityType: "coding_challenge",
          difficulty: "intermediate",
        }),
        "198.51.100.86"
      )
    );
    expect(practiceRes.status).toBe(200);

    const fitRes = await oppFitPost(
      makeReq(
        "/api/ai/opportunity-fit",
        JSON.stringify({
          profile: demo.profile,
          opportunity: demo.opportunities[0],
        }),
        "198.51.100.87"
      )
    );
    expect(fitRes.status).toBe(200);

    const chatRes = await chatPost(
      makeReq(
        "/api/ai/chat",
        JSON.stringify({
          profile: demo.profile,
          skillGap: demo.skillGap,
          roadmap: demo.roadmap,
          message: "What is my top priority this week?",
        }),
        "198.51.100.88"
      )
    );
    expect(chatRes.status).toBe(200);

    const weeklyRes = await weeklyPlanPost(
      makeReq(
        "/api/ai/weekly-plan",
        JSON.stringify({ profile: demo.profile, weeklyHoursBudget: 9 }),
        "198.51.100.89"
      )
    );
    expect(weeklyRes.status).toBe(200);

    const resumeRes = await resumePost(
      makeReq(
        "/api/ai/resume",
        JSON.stringify({
          action: "review_resume",
          profile: demo.profile,
          targetRole: "AI Full-Stack Engineer",
          resumeText:
            "Built full-stack TypeScript and Next.js web applications with REST APIs and PostgreSQL.",
        }),
        "198.51.100.90"
      )
    );
    expect(resumeRes.status).toBe(200);
  });

  it("gates incomplete profiles via insufficientContext", async () => {
    const empty = createDemoState().profile;
    empty.careerGoal = "";
    empty.technicalSkills = [];
    empty.softSkills = [];

    const res = await projectsPost(
      makeReq("/api/ai/projects", JSON.stringify({ profile: empty }), "198.51.100.95")
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as { insufficientContext: boolean };
    expect(json.insufficientContext).toBe(true);
  });

  it("reports live mode from GET /api/ai/status when GEMINI_API_KEY is configured", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "AIzaSyDummyIntegrationCheckValue";
    try {
      const res = await statusGet();
      expect(res.status).toBe(200);
      const json = (await res.json()) as { mode: string; liveAiAvailable: boolean };
      expect(json.mode).toBe("live");
      expect(json.liveAiAvailable).toBe(true);
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
      else delete process.env.GEMINI_API_KEY;
    }
  });

  it("rejects oversized (>128KB) payloads with HTTP 413 across AI routes", async () => {
    const demo = createDemoState();
    const hugeBody = JSON.stringify({
      profile: demo.profile,
      message: "x".repeat(140_000),
    });
    const res = await chatPost(
      makeReq("/api/ai/chat", hugeBody, "198.51.100.120")
    );
    expect(res.status).toBe(413);
  });

  it("enforces sliding-window HTTP 429 rate limiting directly on AI route handlers", async () => {
    const demo = createDemoState();
    const rateIp = "198.51.100.244";
    let got429 = false;
    let retryAfterHeader: string | null = null;

    for (let i = 0; i < 32; i++) {
      const res = await assessPost(
        makeReq("/api/ai/assess", JSON.stringify({ profile: demo.profile }), rateIp)
      );
      if (res.status === 429) {
        got429 = true;
        retryAfterHeader = res.headers.get("retry-after");
        break;
      }
    }

    expect(got429).toBe(true);
    expect(Number(retryAfterHeader)).toBeGreaterThanOrEqual(1);
  });
});
