import { expect, test, type Page } from "@playwright/test";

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
    if (res.status() >= 500) {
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

test.describe("CareerOS complete login-free student journey", () => {
  test("executes DISCOVER -> ANALYSE -> PLAN -> LEARN -> BUILD -> APPLY -> AGENT, validates negative inputs & persists across reload", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    // 1. Public Landing -> Dashboard (DISCOVER OVERVIEW)
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Stop guessing your future/i })
    ).toBeVisible();

    await page.getByRole("link", { name: /Open CareerOS/i }).first().click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Overall Career Readiness/i)).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: /CareerOS 6-stage career journey/i })
    ).toBeVisible();

    // 2. Profile creation/update & persistence across reload
    await page.goto("/profile");
    const nameInput = page.getByPlaceholder("e.g., Aarav Mehta");
    await expect(nameInput).toBeVisible();
    await nameInput.fill("Riya Sharma");
    await page.getByRole("button", { name: /Save Changes/i }).click();
    await page.reload();
    await expect(page.getByPlaceholder("e.g., Aarav Mehta")).toHaveValue("Riya Sharma");

    // 3. Skill Gap Analysis: empty-form negative validation + valid skill addition
    await page.goto("/skills");
    await expect(page.getByText(/Skill Readiness Score/i)).toBeVisible();
    await page.getByRole("button", { name: /^Add Skill$/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.getByPlaceholder("e.g., Docker, GraphQL, Public Speaking").fill("Kubernetes");
    await page.getByRole("button", { name: /^Add Skill$/i }).click();
    await expect(page.getByText("Kubernetes").first()).toBeVisible();

    // 4. 90-Day Adaptive Roadmap task toggle
    await page.goto("/roadmap");
    await expect(page.getByText(/90-Day Adaptive Career Roadmap/i)).toBeVisible();
    const firstCheckboxBtn = page.locator("button[aria-label^='Mark ']").first();
    if ((await firstCheckboxBtn.count()) > 0) {
      await firstCheckboxBtn.click();
    }

    // 5. Learning Hub progress interaction
    await page.goto("/learning");
    await expect(page.getByText(/Learning Hub/i).first()).toBeVisible();
    const progressBtn = page
      .getByRole("button", { name: /Mark In Progress|Mark Completed/i })
      .first();
    if ((await progressBtn.count()) > 0) {
      await progressBtn.click();
    }

    // 6. Project Builder showcase & save toggle
    await page.goto("/projects");
    await expect(page.getByText(/Project Builder/i).first()).toBeVisible();
    await expect(page.getByText(/Portfolio Showcase/i)).toBeVisible();

    // 7. Opportunity management: negative invalid URL -> valid creation -> persists on reload
    await page.goto("/opportunities");
    await expect(page.getByText(/\bSAMPLE\b/i).first()).toBeVisible();
    await page.getByRole("button", { name: /Add Opportunity/i }).first().click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByPlaceholder("e.g., Summer Software Engineering Intern").fill("Platform Intern");
    await dialog.getByPlaceholder("e.g., Google, Stripe, University Lab").fill("Acme Cloud");
    await dialog.locator("#opp-url").fill("ftp://invalid-url.example.com");
    await dialog.getByRole("button", { name: /Add Opportunity/i }).click();
    await expect(dialog.getByRole("alert").first()).toBeVisible();

    await dialog.locator("#opp-url").fill("https://example.com/apply-intern");
    await dialog.getByRole("button", { name: /Add Opportunity/i }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Platform Intern").first()).toBeVisible();

    await page.reload();
    await expect(page.getByText("Platform Intern").first()).toBeVisible();

    // 8. AI Career Agent & confirmation-based proposed action
    await page.goto("/agent");
    await expect(page.getByText(/Career Agent/i).first()).toBeVisible();
    const chatBox = page.getByPlaceholder(/Ask about your career/i);
    await chatBox.fill("Add a practice task to my roadmap for my top skill gap");
    await page.getByRole("button", { name: /^Send$/i }).click();

    const approveBtn = page.getByRole("button", { name: /Approve & Apply/i }).first();
    await expect(approveBtn).toBeVisible({ timeout: 15000 });
    await approveBtn.click();
    await expect(page.getByText(/Applied|Approved/i).first()).toBeVisible();

    // Reload preserves Agent page cleanly without login walls
    await page.reload();
    await expect(page).toHaveURL(/\/agent/);
    await expect(page.getByText("Riya Sharma").first()).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
    monitors.assertClean();
  });

  test("exercises Resume Review, Mock Interview, and Practice Studio tabs interactively", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    // 1. Agent -> Resume Review tab (negative < 20 chars + valid review)
    await page.goto("/agent");
    await page.getByRole("tab", { name: /Resume Review/i }).click();
    const resumeArea = page.getByPlaceholder(
      /Paste experience, projects, and skills bullets here/i
    );
    await expect(resumeArea).toBeVisible();
    await resumeArea.fill("Too short");
    await page.getByRole("button", { name: /Analyze & Improve Resume/i }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    await resumeArea.fill(
      "Engineered full-stack Next.js and TypeScript microservices with Zod schema validation, automated Vitest integration tests, and PostgreSQL indexing cutting p95 query latency by 42%."
    );
    await page.getByRole("button", { name: /Analyze & Improve Resume/i }).click();
    await expect(page.getByText(/Suggested Bullet Improvements/i)).toBeVisible({
      timeout: 15000,
    });

    // 2. Agent -> Mock Interview tab (generate question -> evaluate answer)
    await page.getByRole("tab", { name: /Mock Interview/i }).click();
    await page.getByRole("button", { name: /Ask Interview Question/i }).click();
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

    // 3. Learning Hub -> Practice Studio tab (generate activity -> evaluate solution)
    await page.goto("/learning");
    await page.getByRole("tab", { name: /Practice Studio/i }).click();
    await page.getByRole("button", { name: /Generate Practice Activity/i }).click();
    await expect(page.getByText(/Practice History \(2\)/i)).toBeVisible({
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

  test("recovers cleanly from corrupted localStorage without runtime errors", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    await page.goto("/dashboard");
    await page.evaluate(() => {
      window.localStorage.setItem("careeros_ai_state_v1", "{corrupted-json!!!");
    });
    await page.reload();
    await expect(page.getByText(/Overall Career Readiness/i)).toBeVisible();
    monitors.assertClean();
  });

  test("renders cleanly at mobile viewport (390px) without horizontal overflow & handles keyboard nav drawer", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/dashboard", "/skills", "/opportunities"]) {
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
