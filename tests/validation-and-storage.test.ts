import { beforeEach, describe, expect, it } from "vitest";
import { parseSafeHttpUrl } from "@/lib/utils";
import { isValidHttpUrl, isValidIsoDate } from "@/utils/validation";
import {
  LocalStorageRepository,
  sanitizeLoadedCareerOSState,
} from "@/services/storage/localStorageRepo";
import { createDemoState } from "@/services/storage/demoData";

describe("URL & date validation utilities", () => {
  it("accepts only safe http/https URLs", () => {
    expect(isValidHttpUrl("https://github.com/vercel/next.js")).toBe(true);
    expect(isValidHttpUrl("http://localhost:5000")).toBe(true);
    expect(isValidHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isValidHttpUrl("not a url")).toBe(false);
    expect(isValidHttpUrl("")).toBe(false);
  });

  it("parses optional resource URLs strictly via parseSafeHttpUrl", () => {
    expect(parseSafeHttpUrl("").valid).toBe(true);
    expect(parseSafeHttpUrl("https://react.dev/learn").valid).toBe(true);
    expect(parseSafeHttpUrl("ftp://files.example.com").valid).toBe(false);
    expect(parseSafeHttpUrl("https://localhost").valid).toBe(false);
  });

  it("validates YYYY-MM-DD ISO dates", () => {
    expect(isValidIsoDate("2026-12-03")).toBe(true);
    expect(isValidIsoDate("invalid")).toBe(false);
    expect(isValidIsoDate("2026-99-99")).toBe(false);
  });
});

describe("LocalStorage sanitization & repository recovery", () => {
  it("falls back to clean demo state on primitive or invalid JSON inputs", () => {
    const recoveredNull = sanitizeLoadedCareerOSState(null);
    expect(recoveredNull.profile.name.length).toBeGreaterThan(0);

    const recoveredArray = sanitizeLoadedCareerOSState(["bad"]);
    expect(recoveredArray.projects.length).toBeGreaterThan(0);

    const missingName = sanitizeLoadedCareerOSState({ profile: { name: "   " } });
    expect(missingName.profile.name).toBe(createDemoState().profile.name);
  });

  it("sanitizes corrupted nested arrays and clamps out-of-range proficiencies", () => {
    const corrupted = {
      profile: {
        id: "p1",
        name: "Riya Sharma",
        educationLevel: "InvalidLevel",
        subjects: ["OS", 123, null],
        technicalSkills: [
          { name: "TypeScript", proficiency: 999, category: "technical" },
          { name: "", proficiency: 50, category: "technical" },
          "broken-entry",
        ],
      },
      projects: "not-an-array",
      learningResources: [{ invalid: true }],
      streakDays: -42,
    };

    const sanitized = sanitizeLoadedCareerOSState(corrupted);
    expect(sanitized.profile.name).toBe("Riya Sharma");
    expect(sanitized.profile.educationLevel).toBe("Undergraduate");
    expect(sanitized.profile.subjects).toEqual(["OS"]);
    expect(sanitized.profile.technicalSkills).toEqual([
      { name: "TypeScript", proficiency: 100, category: "technical" },
    ]);
    expect(Array.isArray(sanitized.projects)).toBe(true);
    expect(sanitized.learningResources).toEqual([]);
    expect(sanitized.streakDays).toBe(0);
  });

  describe("browser localStorage round-trip with corrupted storage", () => {
    const store = new Map<string, string>();

    beforeEach(() => {
      store.clear();
      Object.defineProperty(globalThis, "window", {
        configurable: true,
        value: {
          localStorage: {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => {
              store.set(k, v);
            },
          },
        },
      });
    });

    it("recovers cleanly when localStorage contains malformed JSON", async () => {
      store.set("careeros_ai_state_v1", "{corrupted-json");
      const repo = new LocalStorageRepository();
      const loaded = await repo.loadState();
      expect(loaded.profile.name.length).toBeGreaterThan(0);
    });

    it("persists saved updates and resets back to demo state", async () => {
      const repo = new LocalStorageRepository();
      const initial = await repo.loadState();
      initial.profile.careerGoal = "Cloud Platform Engineer";
      const prevAppsCount = initial.applications.length;
      await repo.saveState(initial);

      const reloaded = await repo.loadState();
      expect(reloaded.profile.careerGoal).toBe("Cloud Platform Engineer");
      expect(reloaded.applications.length).toBe(prevAppsCount);

      const reset = await repo.resetToDemo();
      expect(reset.profile.careerGoal).not.toBe("Cloud Platform Engineer");
    });
  });
});
