import { beforeEach, describe, expect, it } from "vitest";
import { parseSafeHttpUrl } from "@/lib/utils";
import { isValidHttpUrl, isValidIsoDate } from "@/utils/validation";
import { isProfileComplete } from "@/utils/profileCompleteness";
import { createEmptyUserState } from "@/services/storage/emptyState";
import {
  LocalStorageRepository,
  sanitizeLoadedCareerOSState,
} from "@/services/storage/localStorageRepo";

describe("URL, date & profile completeness utilities", () => {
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

  it("marks empty user profiles as incomplete until core details are filled", () => {
    const empty = createEmptyUserState({
      email: "alex@gmail.com",
      name: "Alex Roy",
    });
    expect(isProfileComplete(empty.profile)).toBe(false);

    empty.profile.degree = "B.Tech";
    empty.profile.branch = "CSE";
    empty.profile.careerGoal = "AI Engineer";
    empty.profile.technicalSkills = [
      { name: "TypeScript", proficiency: 75, category: "technical" },
    ];
    expect(isProfileComplete(empty.profile)).toBe(true);
  });
});

describe("LocalStorage sanitization & per-email clean empty recovery", () => {
  it("recovers cleanly to empty state on primitive or invalid JSON inputs", () => {
    const recoveredNull = sanitizeLoadedCareerOSState(null, "user@gmail.com");
    expect(recoveredNull.profile.email).toBe("user@gmail.com");
    expect(recoveredNull.profile.careerGoal).toBe("");
    expect(recoveredNull.projects).toEqual([]);
    expect(recoveredNull.opportunities).toEqual([]);

    const recoveredArray = sanitizeLoadedCareerOSState(["bad"], "user@gmail.com");
    expect(recoveredArray.projects).toEqual([]);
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

    const sanitized = sanitizeLoadedCareerOSState(corrupted, "riya@gmail.com");
    expect(sanitized.profile.name).toBe("Riya Sharma");
    expect(sanitized.profile.email).toBe("riya@gmail.com");
    expect(sanitized.profile.educationLevel).toBe("Undergraduate");
    expect(sanitized.profile.subjects).toEqual(["OS"]);
    expect(sanitized.profile.technicalSkills).toEqual([
      { name: "TypeScript", proficiency: 100, category: "technical" },
    ]);
    expect(sanitized.projects).toEqual([]);
    expect(sanitized.learningResources).toEqual([]);
    expect(sanitized.streakDays).toBe(0);
  });

  describe("browser localStorage round-trip scoped by email", () => {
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
      store.set("careeros_ai_state_v2_alex@gmail.com", "{corrupted-json");
      const repo = new LocalStorageRepository();
      const loaded = await repo.loadState("alex@gmail.com");
      expect(loaded.projects).toEqual([]);
      expect(loaded.profile.careerGoal).toBe("");
    });

    it("persists saved updates and resets back to clean empty state", async () => {
      const repo = new LocalStorageRepository();
      const initial = await repo.loadState("alex@gmail.com");
      initial.profile.careerGoal = "Cloud Platform Engineer";
      await repo.saveState(initial, "alex@gmail.com");

      const reloaded = await repo.loadState("alex@gmail.com");
      expect(reloaded.profile.careerGoal).toBe("Cloud Platform Engineer");

      const reset = await repo.resetToDemo("alex@gmail.com");
      expect(reset.profile.careerGoal).toBe("");
      expect(reset.projects).toEqual([]);
    });
  });
});
