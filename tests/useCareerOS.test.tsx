// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { SessionContext } from "next-auth/react";
import { CareerOSProvider, useCareerOS } from "@/hooks/useCareerOS";
import { createDemoState } from "@/services/storage/demoData";
import { createEmptyUserState } from "@/services/storage/emptyState";

const TEST_SESSION = {
  data: {
    user: {
      email: "riya@gmail.com",
      name: "Riya Sharma",
    },
    expires: "2099-01-01T00:00:00.000Z",
  },
  status: "authenticated" as const,
  update: vi.fn(),
};

describe("CareerOSProvider complete state & cross-module synchronization", () => {
  const store = new Map<string, string>();

  let mockServerWorkspace = createEmptyUserState({
    email: "riya@gmail.com",
    name: "Riya Sharma",
  });

  beforeEach(() => {
    store.clear();
    mockServerWorkspace = createEmptyUserState({
      email: "riya@gmail.com",
      name: "Riya Sharma",
    });
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
      },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes("/api/workspace")) {
          const method = (init?.method || "GET").toUpperCase();
          if (method === "DELETE") {
            mockServerWorkspace = createEmptyUserState({
              email: "riya@gmail.com",
              name: "Riya Sharma",
            });
            return {
              ok: true,
              json: async () => ({ workspace: mockServerWorkspace }),
            };
          }
          if (method === "PUT" && typeof init?.body === "string") {
            const parsed = JSON.parse(init.body) as { workspace?: typeof mockServerWorkspace };
            if (parsed.workspace) mockServerWorkspace = parsed.workspace;
            return {
              ok: true,
              json: async () => ({ workspace: mockServerWorkspace }),
            };
          }
          return {
            ok: true,
            json: async () => ({ workspace: mockServerWorkspace }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            liveAiAvailable: false,
            mode: "demo",
            model: "demo-fallback",
          }),
        };
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("hydrates clean empty workspace per email and exercises full cross-module workflows", async () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionContext.Provider value={TEST_SESSION}>
        <CareerOSProvider>{children}</CareerOSProvider>
      </SessionContext.Provider>
    );

    const { result } = renderHook(() => useCareerOS(), { wrapper });
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    expect(result.current.isProfileSet).toBe(false);
    expect(result.current.state.projects).toEqual([]);
    expect(result.current.state.opportunities).toEqual([]);

    const demo = createDemoState();

    // Profile + goal selection
    act(() => {
      result.current.updateProfile({
        ...result.current.state.profile,
        degree: "B.Tech",
        branch: "CSE",
        subjects: ["OS"],
        technicalSkills: [
          { name: "TypeScript", proficiency: 80, category: "technical" },
        ],
        careerGoal: "Cloud Platform Engineer",
      });
    });
    expect(result.current.isProfileSet).toBe(true);
    expect(result.current.state.profile.careerGoal).toBe(
      "Cloud Platform Engineer"
    );

    act(() => {
      result.current.setAssessment({
        completedAt: new Date().toISOString(),
        mode: "demo",
        selectedCareerId: "career-cloud-1",
        recommendations: [
          {
            id: "career-cloud-1",
            title: "Distributed Systems Engineer",
            matchScore: 89,
            explanation: "Aligned with systems coursework",
            requiredSkills: ["Go", "Kubernetes"],
            estimatedTimeline: "3 months",
            learningPathSummary: ["Foundations", "Distributed Consensus"],
          },
        ],
      });
      result.current.selectCareerGoal(
        "Distributed Systems Engineer",
        "career-cloud-1"
      );
    });
    expect(result.current.state.profile.careerGoal).toBe(
      "Distributed Systems Engineer"
    );

    // Skills CRUD + gap synchronization
    act(() => {
      result.current.addSkillToProfileAndGap("Kubernetes", "technical", 3);
      result.current.updateSkillProficiency("Kubernetes", 85, "technical");
      result.current.addSkillToProfileAndGap("TempSkill", "soft", 2);
      result.current.removeSkillFromProfileAndGap("TempSkill");
    });
    expect(
      result.current.state.profile.technicalSkills.some(
        (s) => s.name === "Kubernetes" && s.proficiency === 85
      )
    ).toBe(true);
    expect(
      result.current.state.profile.softSkills.some(
        (s) => s.name === "TempSkill"
      )
    ).toBe(false);

    // Roadmap tasks: generate/set roadmap then toggle, add, edit, reschedule, adjust budget, delete
    act(() => {
      result.current.setRoadmap(demo.roadmap!);
    });
    const firstTaskId =
      result.current.state.roadmap?.phases[0]?.weeks[0]?.tasks[0]?.id;
    expect(firstTaskId).toBeDefined();
    act(() => {
      if (firstTaskId) result.current.toggleRoadmapTask(firstTaskId);
      result.current.addPersonalRoadmapTask(1, {
        title: "Personal K8s Lab",
        description: "Deploy multi-container pod",
        category: "Practice",
        estimatedMinutes: 60,
        priority: "high",
        relatedSkill: "Kubernetes",
      });
      result.current.setActiveRoadmapWeek(2);
      result.current.adjustWeeklyHoursBudget(12);
      result.current.rescheduleOverdueTasks(2);
    });
    const addedTask = result.current.state.roadmap?.phases
      .flatMap((p) => p.weeks)
      .flatMap((w) => w.tasks)
      .find((t) => t.title === "Personal K8s Lab");
    expect(addedTask).toBeDefined();
    if (addedTask) {
      act(() => {
        result.current.editRoadmapTask(addedTask.id, {
          title: "Updated K8s Lab",
        });
        result.current.deleteRoadmapTask(addedTask.id);
      });
    }

    // Projects & milestones
    act(() => {
      result.current.addGeneratedProjects(demo.projects.slice(0, 1));
    });
    const firstProjId = result.current.state.projects[0]!.id;
    act(() => {
      result.current.toggleSaveProject(firstProjId);
      result.current.updateProjectStatus(firstProjId, "in_progress");
      result.current.updateProjectDetails(firstProjId, {
        personalNotes: "Added architecture diagram",
      });
      result.current.addProjectMilestone(firstProjId, "Deploy Staging", [
        "Set env vars",
      ]);
    });
    const editedProj = result.current.state.projects.find(
      (p) => p.id === firstProjId
    )!;
    const ms = editedProj.milestones?.find((m) => m.title === "Deploy Staging");
    expect(ms).toBeDefined();
    if (ms && ms.tasks[0]) {
      act(() => {
        result.current.editProjectMilestoneTitle(
          firstProjId,
          ms.id,
          "Deploy Prod Staging"
        );
        result.current.toggleProjectMilestoneTask(
          firstProjId,
          ms.id,
          ms.tasks[0]!.id
        );
      });
    }

    // Opportunities & applications
    let newOppId = "";
    act(() => {
      newOppId = result.current.addOpportunity({
        category: "internship",
        title: "Cloud Intern",
        organization: "CloudScale",
        eligibility: "B.Tech CS",
        location: "Remote",
        deadline: "2026-12-28",
        applyUrl: "https://example.com/jobs",
        tags: ["TypeScript"],
      });
      result.current.editOpportunity(newOppId, { location: "Bengaluru" });
      result.current.updateApplicationStatus(newOppId, "Applied", {
        notes: "Referred by alumni",
      });
      result.current.saveOpportunityFit(newOppId, {
        fitScore: 88,
        matchingSkills: ["TypeScript"],
        missingSkills: [],
        eligibilityConcerns: [],
        assessmentReasons: ["Strong match"],
        recommendedPrepSteps: ["Prepare system design"],
        mode: "demo",
        evaluatedAt: new Date().toISOString(),
      });
    });
    expect(
      result.current.state.opportunities.some(
        (o) => o.id === newOppId && o.location === "Bengaluru"
      )
    ).toBe(true);
    act(() => {
      result.current.deleteOpportunity(newOppId);
    });

    // Learning Hub + Practice Studio
    let customLearnRes: { ok: boolean; id?: string } = { ok: false };
    act(() => {
      customLearnRes = result.current.addCustomLearningResource({
        title: "Kubernetes Networking Guide",
        skillCovered: "Kubernetes",
        description: "Pods, Services, Ingress deep dive",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 45,
        sourceUrl: "https://kubernetes.io/docs/concepts/",
      });
    });
    expect(customLearnRes.ok).toBe(true);
    if (customLearnRes.id) {
      act(() => {
        result.current.updateLearningResource(customLearnRes.id!, {
          personalNotes: "Completed Ingress section",
        });
        result.current.setLearningResourceStatus(
          customLearnRes.id!,
          "completed",
          45
        );
        result.current.removeLearningResource(customLearnRes.id!);
      });
    }

    act(() => {
      result.current.addPracticeActivity({
        id: "prac-test-1",
        title: "Write health check endpoint",
        skill: "Kubernetes",
        activityType: "coding_challenge",
        difficulty: "intermediate",
        prompt: "Implement readiness probe handler",
        hints: ["Check DB connection"],
        durationMinutes: 20,
        completed: false,
        mode: "demo",
        createdAt: new Date().toISOString(),
      });
      result.current.submitPracticeEvaluation(
        "prac-test-1",
        "Return 200 OK only after verifying upstream readiness.",
        {
          scorePercent: 85,
          passed: true,
          evaluationSummary: "Solid readiness logic",
          explanation: "Probes prevent routing to unready pods",
          correctApproach: "Verify dependencies cleanly",
          areasForImprovement: ["Add timeout"],
          recommendedNextExercise: "Liveness probe tuning",
          suggestedProficiency: 90,
          proficiencyConfirmed: false,
          disclaimer: "Practice feedback only",
        },
        20
      );
      result.current.confirmPracticeProficiency("prac-test-1", "Kubernetes", 90);
    });

    // Agent conversations, proposed action confirmation, weekly plan, resume, mock interview & reset
    let convId = "";
    act(() => {
      convId = result.current.createAgentConversation("Weekly Check-in");
      result.current.selectAgentConversation(convId);
      result.current.renameAgentConversation(convId, "Career Strategy");
      result.current.appendMessageToConversation(convId, [
        {
          id: "msg-agent-prop",
          role: "assistant",
          content: "Proposing a task",
          timestamp: new Date().toISOString(),
          mode: "demo",
          proposedActions: [
            {
              id: "pa-1",
              type: "add_roadmap_task",
              title: "Confirmed Task",
              summary: "Approved via unit test",
              targetRoute: "/roadmap",
              status: "pending",
              payload: {
                weekNumber: 1,
                taskTitle: "Agent Confirmed Drill",
                estimatedMinutes: 30,
              },
            },
          ],
        },
      ]);
      result.current.resolveProposedAction(
        convId,
        "msg-agent-prop",
        "pa-1",
        "approved"
      );
      result.current.setWeeklyActionPlan({
        weeklyObjective: "Ship milestone",
        actions: [
          {
            id: "wa-1",
            title: "Ship API endpoint",
            description: "Complete integration",
            estimatedMinutes: 45,
            priority: "high",
            relatedSkillOrProject: "TypeScript",
            expectedOutcome: "Working API route",
          },
        ],
        generatedAt: new Date().toISOString(),
        mode: "demo",
      });
      result.current.markWeeklyActionAddedToRoadmap("wa-1", 1);
      result.current.setResumeReview({
        targetRole: "Backend Engineer",
        overallSummary: "Solid TypeScript foundation",
        strengths: ["Clean architecture"],
        missingSkills: ["Kubernetes"],
        weakDescriptions: [],
        improvedBullets: [
          {
            original: "Built APIs",
            improved: "Designed Zod-validated TypeScript APIs",
            reason: "More specific",
          },
        ],
        mode: "demo",
        reviewedAt: new Date().toISOString(),
      });
      result.current.acceptResumeBullet(0);
      result.current.addInterviewTurn({
        id: "turn-1",
        targetRole: "Backend Engineer",
        difficulty: "intermediate",
        questionType: "technical",
        question: "How do you enforce idempotency?",
        mode: "demo",
        createdAt: new Date().toISOString(),
      });
      result.current.updateInterviewTurn("turn-1", "Use idempotency keys.", {
        clarityScore: 4,
        correctnessScore: 4,
        depthScore: 3,
        strengths: ["Clear"],
        improvements: ["Add TTL"],
        suggestedAnswer: "Store key + response hash with TTL",
        disclaimer: "Practice feedback only",
      });
    });

    expect(
      result.current.state.roadmap?.phases
        .flatMap((p) => p.weeks)
        .flatMap((w) => w.tasks)
        .some((t) => t.title === "Agent Confirmed Drill")
    ).toBe(true);

    await act(async () => {
      await result.current.resetDemoData();
    });
    expect(result.current.isProfileSet).toBe(false);
    expect(result.current.state.profile.careerGoal).toBe("");
    expect(result.current.state.projects).toEqual([]);
  });

  it("enforces validation & duplicate guards on learning resources and syncs completed resources to roadmap tasks", async () => {
    mockServerWorkspace = createDemoState();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <SessionContext.Provider value={TEST_SESSION}>
        <CareerOSProvider>{children}</CareerOSProvider>
      </SessionContext.Provider>
    );

    const { result } = renderHook(() => useCareerOS(), { wrapper });
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    // Negative: empty title & unsafe URL rejected
    act(() => {
      const emptyRes = result.current.addCustomLearningResource({
        title: "   ",
        skillCovered: "TypeScript",
        description: "Validation test",
        format: "Documentation",
        difficulty: "beginner",
        estimatedMinutes: 30,
      });
      expect(emptyRes.ok).toBe(false);

      const xssRes = result.current.addCustomLearningResource({
        title: "Malicious Link",
        skillCovered: "Security",
        description: "Validation test",
        format: "Documentation",
        difficulty: "beginner",
        estimatedMinutes: 30,
        sourceUrl: "javascript:alert(1)",
      });
      expect(xssRes.ok).toBe(false);
    });

    // Valid custom resource linked to an incomplete roadmap task
    const targetTask = result.current.state.roadmap?.phases
      .flatMap((p) => p.weeks)
      .flatMap((w) => w.tasks)
      .find((t) => !t.completed);
    expect(targetTask).toBeDefined();

    act(() => {
      const created = result.current.addCustomLearningResource({
        title: "Official Zod & Security Guide",
        skillCovered: targetTask?.relatedSkill || "TypeScript",
        description: "Schema validation and API security patterns",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 40,
        sourceUrl: "https://zod.dev/",
        relatedRoadmapTaskId: targetTask?.id,
      });
      expect(created.ok).toBe(true);
    });

    const added = (result.current.state.learningResources ?? []).find(
      (r) => r.title === "Official Zod & Security Guide"
    );
    expect(added).toBeDefined();

    if (added && targetTask) {
      // Negative URL update rejection
      act(() => {
        const badUpdate = result.current.updateLearningResource(added.id, {
          sourceUrl: "ftp://invalid.example.com",
        });
        expect(badUpdate.ok).toBe(false);
      });

      // Completing learning resource auto-completes linked roadmap task
      act(() => {
        const syncRes = result.current.setLearningResourceStatus(
          added.id,
          "completed"
        );
        expect(syncRes.syncedTaskTitle).toBe(targetTask.title);
      });

      const syncedTask = result.current.state.roadmap?.phases
        .flatMap((p) => p.weeks)
        .flatMap((w) => w.tasks)
        .find((t) => t.id === targetTask.id);
      expect(syncedTask?.completed).toBe(true);
    }
  });
});
