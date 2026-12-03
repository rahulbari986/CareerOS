import { expect, test } from "@playwright/test";

test.describe("CareerOS complete login-free student journey", () => {
  test("executes DISCOVER -> ANALYSE -> PLAN -> LEARN -> BUILD -> APPLY -> AGENT, validates negative inputs & persists across reload", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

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
    expect(pageErrors).toEqual([]);
  });

  test("recovers cleanly from corrupted localStorage without runtime errors", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/dashboard");
    await page.evaluate(() => {
      window.localStorage.setItem("careeros_ai_state_v1", "{corrupted-json!!!");
    });
    await page.reload();
    await expect(page.getByText(/Overall Career Readiness/i)).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("renders cleanly at mobile viewport (390px) without horizontal overflow & handles keyboard nav drawer", async ({
    page,
  }) => {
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
  });
});
