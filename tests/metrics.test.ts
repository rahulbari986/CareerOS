import { describe, expect, it } from "vitest";
import {
  computeRoadmapStats,
  computeSkillReadinessScore,
  computeSkillStatus,
  deriveDashboardMetrics,
  deriveNextBestAction,
  deriveNextLearningAction,
  levelToRating,
  ratingToLevel,
  recalculateSkillGap,
} from "@/utils/metrics";
import { createDemoState } from "@/services/storage/demoData";

describe("CareerOS metrics & derived calculations", () => {
  it("converts percentages to 1-5 ratings and back cleanly", () => {
    expect(levelToRating(0)).toBe(1);
    expect(levelToRating(20)).toBe(1);
    expect(levelToRating(60)).toBe(3);
    expect(levelToRating(100)).toBe(5);

    expect(ratingToLevel(1)).toBe(20);
    expect(ratingToLevel(3)).toBe(60);
    expect(ratingToLevel(5)).toBe(100);
    expect(ratingToLevel(9)).toBe(100);
  });

  it("classifies skill status thresholds accurately", () => {
    expect(computeSkillStatus(85, 85)).toBe("mastered");
    expect(computeSkillStatus(90, 80)).toBe("mastered");
    expect(computeSkillStatus(55, 80)).toBe("developing");
    expect(computeSkillStatus(20, 80)).toBe("missing");
  });

  it("recalculates skill readiness score and gaps from actual items", () => {
    const demo = createDemoState();
    expect(demo.skillGap).not.toBeNull();
    const updated = recalculateSkillGap(demo.skillGap!);
    expect(updated.readinessScore).toBeGreaterThan(0);
    expect(updated.readinessScore).toBeLessThanOrEqual(100);
    expect(computeSkillReadinessScore([])).toBe(0);
  });

  it("derives non-hardcoded dashboard and roadmap metrics", () => {
    const demo = createDemoState();
    const metrics = deriveDashboardMetrics(demo);
    const roadmapStats = computeRoadmapStats(demo.roadmap);

    expect(metrics.totalTasksCount).toBe(roadmapStats.totalTasksCount);
    expect(metrics.completedTasksCount).toBe(roadmapStats.completedTasksCount);
    expect(metrics.overallReadiness).toBeGreaterThanOrEqual(0);
    expect(metrics.overallReadiness).toBeLessThanOrEqual(100);

    // Completing an additional task measurably increases completed count
    const modified = structuredClone(demo);
    const firstPending = modified.roadmap?.phases[0]?.weeks[0]?.tasks.find(
      (t) => !t.completed
    );
    expect(firstPending).toBeDefined();
    if (firstPending) {
      firstPending.completed = true;
    }
    const nextMetrics = deriveDashboardMetrics(modified);
    expect(nextMetrics.completedTasksCount).toBe(metrics.completedTasksCount + 1);
  });

  it("returns insufficientContext NextBestAction when goal or skills are missing", () => {
    const emptyState = createDemoState();
    emptyState.profile.careerGoal = "";
    emptyState.profile.technicalSkills = [];
    emptyState.profile.softSkills = [];

    const nba = deriveNextBestAction(emptyState);
    expect(nba.insufficientContext).toBe(true);
    expect(nba.route).toBe("/profile");
  });

  it("prioritizes non-sample application follow-up and in-progress learning", () => {
    const state = createDemoState();
    const learnAction = deriveNextLearningAction(state);
    expect(learnAction.route.startsWith("/learning")).toBe(true);

    // Add a user-supplied opportunity with follow-up date
    state.opportunities.unshift({
      id: "user-opp-1",
      category: "internship",
      title: "Backend Intern",
      organization: "Acme Labs",
      eligibility: "3rd Year CS",
      location: "Remote",
      deadline: "2026-12-25",
      applyUrl: "https://example.com/apply",
      source: "user",
      isSampleData: false,
      tags: ["TypeScript"],
    });
    state.applications.unshift({
      opportunityId: "user-opp-1",
      status: "Applied",
      followUpDate: "2026-12-10",
      updatedAt: new Date().toISOString(),
    });

    const nba = deriveNextBestAction(state);
    expect(nba.route).toBe("/opportunities");
    expect(nba.title).toContain("Backend Intern");
  });

  it("handles overdue tasks, high priority gaps, active projects, and weekly tasks in NextBestAction", () => {
    const state = createDemoState();
    // Strip active non-sample follow-ups and set overdue tasks in week 1 while currentWeekNumber = 2
    state.applications = [];
    if (state.roadmap) {
      state.roadmap.currentWeekNumber = 2;
    }
    const overdueNba = deriveNextBestAction(state);
    expect(overdueNba.route).toBe("/roadmap");
    expect(overdueNba.title.toLowerCase()).toContain("overdue");

    // Clear overdue by resetting currentWeekNumber = 1; ensure active in-progress project fallback branch runs
    if (state.roadmap) {
      state.roadmap.currentWeekNumber = 1;
    }
    if (state.skillGap) {
      state.skillGap.items = state.skillGap.items.map((i) => ({
        ...i,
        gapScore: 0,
        status: "mastered",
      }));
    }
    const proj = state.projects.find((p) => p.saved);
    if (proj) proj.status = "in_progress";
    const activeProjNba = deriveNextBestAction(state);
    expect(activeProjNba.route).toBe("/projects");
  });

  it("handles zero-skill readiness, completed project weights, and all learning action branches", () => {
    const base = createDemoState();

    // Zero skills + null roadmap/skillGap
    const minimal = structuredClone(base);
    minimal.skillGap = null;
    minimal.roadmap = null;
    minimal.profile.technicalSkills = [];
    minimal.profile.softSkills = [];
    minimal.projects = minimal.projects.map((p) => ({ ...p, saved: false }));
    const minMetrics = deriveDashboardMetrics(minimal);
    expect(minMetrics.totalTrackedSkills).toBe(0);
    expect(minMetrics.overallReadiness).toBeGreaterThanOrEqual(0);
    expect(minMetrics.overallReadiness).toBeLessThanOrEqual(100);

    // Completed saved project lifts readiness vs uncompleted project
    const withProjectDone = structuredClone(base);
    withProjectDone.projects = withProjectDone.projects.map((p, idx) =>
      idx === 0 ? { ...p, saved: true, status: "completed" } : { ...p, saved: false }
    );
    const withProjectIdea = structuredClone(base);
    withProjectIdea.projects = withProjectIdea.projects.map((p, idx) =>
      idx === 0 ? { ...p, saved: true, status: "idea" } : { ...p, saved: false }
    );
    expect(deriveDashboardMetrics(withProjectDone).overallReadiness).toBeGreaterThanOrEqual(
      deriveDashboardMetrics(withProjectIdea).overallReadiness
    );

    // Learning action transitions: in_progress -> saved -> gap fallback -> practice fallback
    const learnState = structuredClone(base);
    learnState.learningResources = [
      {
        id: "lr-saved-only",
        title: "System Design Primer",
        skillCovered: "System Design",
        description: "Architectural patterns",
        format: "Documentation",
        difficulty: "intermediate",
        estimatedMinutes: 45,
        loggedMinutes: 0,
        status: "saved",
        urlVerified: false,
        source: "user",
        mode: "demo",
        whyRecommended: "Needed for scalability",
        searchSuggestion: "system design primer",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    expect(deriveNextLearningAction(learnState).title).toContain("System Design Primer");

    learnState.learningResources = [];
    expect(deriveNextLearningAction(learnState).route).toContain("/learning?skill=");

    if (learnState.skillGap) {
      learnState.skillGap.items = learnState.skillGap.items.map((i) => ({
        ...i,
        status: "mastered",
        gapScore: 0,
      }));
    }
    expect(deriveNextLearningAction(learnState).title).toContain("practice challenge");
  });
});
