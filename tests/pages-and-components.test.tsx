// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { ThemeProvider } from "next-themes";
import { CareerOSProvider } from "@/hooks/useCareerOS";
import { AppShell } from "@/components/layout/AppShell";
import DashboardPage from "@/app/dashboard/page";
import ProfilePage from "@/app/profile/page";
import SkillGapAnalysisPage from "@/app/skills/page";
import RoadmapPage from "@/app/roadmap/page";
import LearningPage from "@/app/learning/page";
import ProjectsPage from "@/app/projects/page";
import OpportunitiesPage from "@/app/opportunities/page";
import AgentPage from "@/app/agent/page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/image", () => ({
  default: (
    props: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }
  ) => {
    const { priority: _priority, ...rest } = props;
    void _priority;
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...rest} alt={rest.alt ?? ""} />;
  },
}));

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }
});

describe("Workspace pages, AppShell & accessibility integration", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          liveAiAvailable: false,
          mode: "demo",
          model: "demo-fallback",
        }),
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function renderWithProviders(ui: React.ReactElement) {
    return render(
      <ThemeProvider attribute="class" defaultTheme="light">
        <CareerOSProvider>
          <AppShell>{ui}</AppShell>
        </CareerOSProvider>
      </ThemeProvider>
    );
  }

  it("renders AppShell + Dashboard with skip link, 6-stage journey strip & 0 axe violations", async () => {
    const { container } = renderWithProviders(<DashboardPage />);

    await waitFor(() =>
      expect(screen.getByText(/Welcome back/i)).toBeTruthy()
    );
    expect(screen.getByText(/Skip to main content/i)).toBeTruthy();
    expect(
      screen.getByRole("navigation", {
        name: /CareerOS 6-stage career journey/i,
      })
    ).toBeTruthy();
    expect(screen.getByText(/Overall Career Readiness/i)).toBeTruthy();

    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it("renders Profile, Skills, Roadmap, Learning, Projects, Opportunities & Agent pages cleanly", async () => {
    const pages: [string, React.ReactElement, RegExp][] = [
      ["profile", <ProfilePage key="p" />, /Student Profile|Career Discovery/i],
      ["skills", <SkillGapAnalysisPage key="s" />, /Skill Readiness Score/i],
      ["roadmap", <RoadmapPage key="r" />, /90-Day Adaptive Roadmap|Roadmap/i],
      ["learning", <LearningPage key="l" />, /Learning Hub/i],
      ["projects", <ProjectsPage key="pr" />, /Project Builder/i],
      ["opportunities", <OpportunitiesPage key="o" />, /Opportunities/i],
      ["agent", <AgentPage key="a" />, /Career Agent/i],
    ];

    for (const [name, el, matcher] of pages) {
      const { unmount } = renderWithProviders(el);
      await waitFor(() =>
        expect(screen.getAllByText(matcher).length, `${name} heading`).toBeGreaterThan(0)
      );
      unmount();
    }
  });
});
