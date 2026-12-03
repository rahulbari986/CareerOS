import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createDemoState } from "@/services/storage/demoData";
import * as aiClient from "@/services/ai/client";
import { POST as assessPost } from "@/app/api/ai/assess/route";
import { POST as chatPost } from "@/app/api/ai/chat/route";
import { POST as roadmapPost } from "@/app/api/ai/roadmap/route";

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
});
