import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

const E2E_AUTH_SECRET =
  process.env.AUTH_SECRET || "careeros-playwright-e2e-test-secret-32chars";

function attachRuntimeMonitors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on("pageerror", (err) => pageErrors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("requestfailed", (req) => {
    const failureText = req.failure()?.errorText ?? "unknown";
    if (failureText !== "net::ERR_ABORTED") {
      failedRequests.push(`${req.method()} ${req.url()} (${failureText})`);
    }
  });
  page.on("response", (res) => {
    // Allow 503 when MONGODB_URI is not configured in local E2E test env
    if (res.status() >= 500 && !(res.url().includes("/api/workspace") && res.status() === 503)) {
      failedRequests.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    assertClean() {
      expect(pageErrors, "uncaught page errors").toEqual([]);
      expect(consoleErrors, "console/hydration errors").toEqual([]);
      expect(failedRequests, "failed HTTP >=500 or network requests").toEqual([]);
    },
  };
}

async function signInTestGoogleSession(
  context: BrowserContext,
  email = "e2e.student@gmail.com",
  name = "Riya Sharma"
) {
  const token = await encode({
    token: {
      sub: `google-${email}`,
      email,
      name,
    },
    secret: E2E_AUTH_SECRET,
    salt: "authjs.session-token",
    maxAge: 60 * 60,
  });

  await context.addCookies([
    {
      name: "authjs.session-token",
      value: token,
      domain: "127.0.0.1",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}

async function completeOnboardingProfile(page: Page) {
  await page.goto("/profile");
  await expect(page.getByPlaceholder("e.g., Aarav Mehta")).toBeVisible();
  await page.getByPlaceholder("e.g., Aarav Mehta").fill("Riya Sharma");
  await page.getByPlaceholder("e.g., B.Tech, B.Sc, MCA").fill("B.Tech");
  await page
    .getByPlaceholder("e.g., Computer Science & Engineering")
    .fill("Computer Science & Engineering");
  await page.getByRole("button", { name: /^Continue$/i }).click();

  await page
    .getByPlaceholder("Add subject (e.g., Distributed Systems)")
    .fill("Distributed Systems");
  await page
    .getByPlaceholder("Add subject (e.g., Distributed Systems)")
    .press("Enter");
  await page.getByRole("button", { name: /^Continue$/i }).click();

  await page
    .getByPlaceholder("e.g., Docker, Public Speaking")
    .fill("TypeScript");
  await page.getByRole("button", { name: /^Add$/i }).first().click();
  await page
    .getByPlaceholder("e.g., Docker, Public Speaking")
    .fill("Next.js");
  await page.getByRole("button", { name: /^Add$/i }).first().click();
  await page.getByRole("button", { name: /^Continue$/i }).click();

  await page
    .getByPlaceholder("e.g., AI Full-Stack Engineer")
    .fill("AI Full-Stack Engineer");
  await page.getByRole("button", { name: /Save Changes/i }).click();
  await expect(page.getByText(/Profile saved/i).first()).toBeVisible();
}

test.describe("CareerOS Google OAuth, empty-state gating & complete student journey", () => {
  test("gates workspace routes behind Google OAuth Login/Sign Up on Landing", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Plan, Learn, Build/i })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /^Login$/i }).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Sign Up with Google|Get Started with Google/i }).first()
    ).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
    await expect(
      page.getByRole("button", { name: /Continue with Google/i })
    ).toBeVisible();

    monitors.assertClean();
  });

  test("shows empty workspace + reminder until profile is filled, then unlocks complete student journey", async ({
    page,
    context,
  }) => {
    test.setTimeout(90_000);
    const monitors = attachRuntimeMonitors(page);
    await signInTestGoogleSession(context);

    // 1. Fresh account starts empty with persistent profile reminder across modules
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByText(/Please fill your details first/i).first()
    ).toBeVisible();
    await expect(page.getByText("0%").first()).toBeVisible();

    await page.goto("/skills");
    await expect(
      page.getByText(/Please fill your details first/i).first()
    ).toBeVisible();

    // 2. Complete profile details -> unlocks workspace and persists across reload
    await completeOnboardingProfile(page);
    await page.reload();
    await expect(page.getByPlaceholder("e.g., Aarav Mehta")).toHaveValue(
      "Riya Sharma"
    );

    await page.goto("/dashboard");
    await expect(page.getByText(/Overall Career Readiness/i)).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: /CareerOS 6-stage career journey/i })
    ).toBeVisible();

    // 3. Skill Gap Analysis: empty-form negative validation + valid skill addition
    await page.goto("/skills");
    await expect(page.getByText(/Skill Readiness Score/i)).toBeVisible();
    await page.getByRole("button", { name: /^Add Skill$/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page
      .getByPlaceholder("e.g., Docker, GraphQL, Public Speaking")
      .fill("Kubernetes");
    await page.getByRole("button", { name: /^Add Skill$/i }).click();
    await expect(page.getByText("Kubernetes").first()).toBeVisible();

    // 4. 90-Day Adaptive Roadmap generation & task toggle
    await page.goto("/roadmap");
    await expect(
      page.getByText(/90-Day Adaptive Career Roadmap/i)
    ).toBeVisible();
    await page
      .getByRole("button", { name: /Regenerate AI Roadmap/i })
      .click();
    const firstCheckboxBtn = page
      .locator("button[aria-label^='Mark ']")
      .first();
    await expect(firstCheckboxBtn).toBeVisible({ timeout: 35000 });
    await firstCheckboxBtn.click();

    // 5. Learning Hub
    await page.goto("/learning");
    await expect(page.getByText(/Learning Hub/i).first()).toBeVisible();

    // 6. Project Builder
    await page.goto("/projects");
    await expect(page.getByText(/Project Builder/i).first()).toBeVisible();

    // 7. Opportunity management: negative invalid URL -> valid creation -> persists on reload
    await page.goto("/opportunities");
    await page.getByRole("button", { name: /Add Opportunity/i }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog
      .getByPlaceholder("e.g., Summer Software Engineering Intern")
      .fill("Platform Intern");
    await dialog
      .getByPlaceholder("e.g., Google, Stripe, University Lab")
      .fill("Acme Cloud");
    await dialog.locator("#opp-url").fill("ftp://invalid-url.example.com");
    await dialog.getByRole("button", { name: /Add Opportunity/i }).click();
    await expect(dialog.getByRole("alert").first()).toBeVisible();

    await dialog.locator("#opp-url").fill("https://example.com/apply-intern");
    await dialog.getByRole("button", { name: /Add Opportunity/i }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Platform Intern").first()).toBeVisible();

    await page.reload();
    await expect(page.getByText("Platform Intern").first()).toBeVisible();

    // 8. AI Career Agent
    await page.goto("/agent");
    await expect(page.getByText(/Career Agent/i).first()).toBeVisible();
    const chatBox = page.getByPlaceholder(/Ask about your career/i);
    await chatBox.fill("Add a practice task to my roadmap for my top skill gap");
    await page.getByRole("button", { name: /^Send$/i }).click();

    const approveBtn = page
      .getByRole("button", { name: /Approve & Apply/i })
      .first();
    await expect(approveBtn).toBeVisible({ timeout: 30000 });
    await approveBtn.click();
    await expect(page.getByText(/Applied|Approved/i).first()).toBeVisible();

    monitors.assertClean();
  });

  test("exercises Resume Review, Mock Interview, and Practice Studio tabs interactively", async ({
    page,
    context,
  }) => {
    const monitors = attachRuntimeMonitors(page);
    await signInTestGoogleSession(context);
    await completeOnboardingProfile(page);

    await page.goto("/agent");
    await page.getByRole("tab", { name: /Resume Review/i }).click();
    const resumeArea = page.getByPlaceholder(
      /Paste experience, projects, and skills bullets here/i
    );
    await expect(resumeArea).toBeVisible();
    await resumeArea.fill("Too short");
    await page
      .getByRole("button", { name: /Analyze & Improve Resume/i })
      .click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    await resumeArea.fill(
      "Engineered full-stack Next.js and TypeScript microservices with Zod schema validation, automated Vitest integration tests, and PostgreSQL indexing cutting p95 query latency by 42%."
    );
    await page
      .getByRole("button", { name: /Analyze & Improve Resume/i })
      .click();
    await expect(page.getByText(/Suggested Bullet Improvements/i)).toBeVisible({
      timeout: 15000,
    });

    await page.getByRole("tab", { name: /Mock Interview/i }).click();
    await page
      .getByRole("button", { name: /Ask Interview Question/i })
      .click();
    const interviewBox = page.getByPlaceholder(/Write your answer clearly/i);
    await expect(interviewBox).toBeVisible({ timeout: 15000 });
    await interviewBox.fill(
      "I separate read and write bottlenecks, use idempotency keys backed by atomic updates, validate payloads strictly with Zod, and bound upstream API timeouts with deterministic fallbacks."
    );
    await page
      .getByRole("button", { name: /Submit Answer for Evaluation/i })
      .click();
    await expect(page.getByText(/Suggested Stronger Answer/i)).toBeVisible({
      timeout: 15000,
    });

    await page.goto("/learning");
    await page.getByRole("tab", { name: /Practice Studio/i }).click();
    await page
      .getByRole("button", { name: /Generate Practice Activity/i })
      .click();
    await expect(page.getByText(/Practice History \(1\)/i)).toBeVisible({
      timeout: 20000,
    });
    const solutionBox = page.getByPlaceholder(
      /Write your code snippet, schema, architectural reasoning/i
    );
    await expect(solutionBox).toBeVisible();
    await solutionBox.fill(
      "Validate request payload size before JSON.parse to return 413 cleanly, enforce strict Zod schemas with safeParse, and sanitize error details before returning JSON."
    );
    await page
      .getByRole("button", { name: /Submit Answer for Evaluation/i })
      .click();
    await expect(page.getByText(/Concept Explanation/i)).toBeVisible({
      timeout: 20000,
    });

    monitors.assertClean();
  });

  test("renders all pages cleanly across desktop & mobile with sticky sidebar & 0 horizontal overflow", async ({
    page,
    context,
  }) => {
    const monitors = attachRuntimeMonitors(page);
    await signInTestGoogleSession(context);

    const allRoutes = [
      "/",
      "/login",
      "/dashboard",
      "/profile",
      "/skills",
      "/roadmap",
      "/learning",
      "/projects",
      "/opportunities",
      "/agent",
    ];

    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of allRoutes) {
      await page.goto(route);
      await expect(page.locator("#main-content")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `desktop overflow on ${route}`).toBe(false);
    }

    await page.goto("/dashboard");
    await page.evaluate(() => window.scrollTo(0, 600));
    const stickyTop = await page.evaluate(() => {
      const aside = document.querySelector("aside");
      return aside ? Math.round(aside.getBoundingClientRect().top) : -1;
    });
    expect(stickyTop, "desktop sidebar stays pinned while scrolling").toBe(0);
    await page.evaluate(() => window.scrollTo(0, 0));

    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of allRoutes) {
      await page.goto(route);
      await expect(page.locator("#main-content")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `mobile overflow on ${route}`).toBe(false);
    }

    await page.getByRole("button", { name: /Open navigation menu/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    monitors.assertClean();
  });
});
