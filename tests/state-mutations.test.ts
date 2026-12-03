import { describe, expect, it } from "vitest";
import { createDemoState } from "@/services/storage/demoData";
import {
  applyApplicationStatusToState,
  applyPersonalRoadmapTaskToState,
  applyProjectStatusToState,
  applySkillProficiencyToState,
} from "@/services/storage/stateMutations";

describe("Pure CareerOS domain state reducers", () => {
  it("adds a personal roadmap task to an existing week and clamps duration bounds", () => {
    const demo = createDemoState();
    const week1Count =
      demo.roadmap?.phases[0]?.weeks[0]?.tasks.length ?? 0;

    const next = applyPersonalRoadmapTaskToState(demo, 1, {
      title: "  Implement API rate-limiter drill  ",
      description: "",
      category: "Practice",
      estimatedMinutes: 999,
      priority: "high",
      relatedSkill: "TypeScript",
    });

    const updatedWeek1 = next.roadmap?.phases[0]?.weeks[0]?.tasks ?? [];
    expect(updatedWeek1.length).toBe(week1Count + 1);
    const added = updatedWeek1[updatedWeek1.length - 1]!;
    expect(added.title).toBe("Implement API rate-limiter drill");
    expect(added.estimatedMinutes).toBe(240);
    expect(added.isPersonal).toBe(true);
    expect(added.completed).toBe(false);
  });

  it("bootstraps a minimal roadmap cleanly when roadmap is null", () => {
    const state = createDemoState();
    state.roadmap = null;

    const next = applyPersonalRoadmapTaskToState(state, 2, {
      title: "Review REST validation patterns",
      description: "Practice Zod request parsing",
      category: "Learning",
      estimatedMinutes: 5,
      priority: "medium",
    });

    expect(next.roadmap).not.toBeNull();
    expect(next.roadmap?.phases[0]?.weeks[0]?.tasks[0]?.estimatedMinutes).toBe(
      15
    );
  });

  it("updates skill proficiency, recalculates skillGap, and marks affected tasks", () => {
    const demo = createDemoState();
    const targetSkill = demo.skillGap?.items[0]?.skill ?? "TypeScript";
    const next = applySkillProficiencyToState(demo, targetSkill, 95, "technical");

    const updatedGap = next.skillGap?.items.find(
      (i) => i.skill.toLowerCase() === targetSkill.toLowerCase()
    );
    expect(updatedGap?.currentLevel).toBe(95);
    expect(next.skillGap?.isOutdated).toBe(true);
    expect(next.roadmap?.isOutdated).toBe(true);

    // Adding a brand-new soft skill preserves technical list and appends to softSkills
    const withNewSoft = applySkillProficiencyToState(
      demo,
      "Public Speaking",
      150,
      "soft"
    );
    expect(
      withNewSoft.profile.softSkills.some(
        (s) => s.name === "Public Speaking" && s.proficiency === 100
      )
    ).toBe(true);
  });

  it("transitions project status and marks project as saved", () => {
    const demo = createDemoState();
    const project = demo.projects[0]!;
    const next = applyProjectStatusToState(demo, project.id, "completed");
    const updated = next.projects.find((p) => p.id === project.id);
    expect(updated?.status).toBe("completed");
    expect(updated?.saved).toBe(true);
  });

  it("creates and updates tracked opportunity applications without duplicates", () => {
    const demo = createDemoState();
    const targetOppId = "custom-opp-verify";
    const created = applyApplicationStatusToState(
      demo,
      targetOppId,
      "Applied",
      { notes: "Submitted portfolio link", followUpDate: "2026-12-20" }
    );
    const createdApp = created.applications.find(
      (a) => a.opportunityId === targetOppId
    );
    expect(createdApp?.status).toBe("Applied");
    expect(createdApp?.appliedDate).toBeDefined();
    expect(createdApp?.followUpDate).toBe("2026-12-20");

    const updated = applyApplicationStatusToState(
      created,
      targetOppId,
      "Interview"
    );
    expect(
      updated.applications.filter((a) => a.opportunityId === targetOppId).length
    ).toBe(1);
    expect(
      updated.applications.find((a) => a.opportunityId === targetOppId)?.status
    ).toBe("Interview");
  });
});
