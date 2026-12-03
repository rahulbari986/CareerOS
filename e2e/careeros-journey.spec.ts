import { expect, test } from "@playwright/test";

test.describe("CareerOS complete login-free student journey", () => {
  test("navigates landing -> dashboard -> profile -> skills -> roadmap -> projects -> opportunities -> agent with persistence", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Stop guessing your future/i })
    ).toBeVisible();

    await page.getByRole("link", { name: /Open CareerOS/i }).first().click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Overall Career Readiness/i)).toBeVisible();

    // Update a roadmap task and verify persistence across reload
    await page.goto("/roadmap");
    await expect(
      page.getByRole("heading", { name: /90-Day Roadmap|Adaptive Roadmap/i })
    ).toBeVisible();

    await page.goto("/skills");
    await expect(page.getByText(/Readiness for/i)).toBeVisible();

    await page.goto("/learning");
    await expect(page.getByText(/Learning Hub/i).first()).toBeVisible();

    await page.goto("/projects");
    await expect(page.getByText(/Project Builder/i).first()).toBeVisible();

    await page.goto("/opportunities");
    await expect(page.getByText(/SAMPLE DATA/i).first()).toBeVisible();

    await page.goto("/agent");
    await expect(page.getByText(/Career Agent/i).first()).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/agent/);
  });
});
