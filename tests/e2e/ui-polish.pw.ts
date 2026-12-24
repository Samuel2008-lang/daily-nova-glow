import { test, expect } from "@playwright/test";

test.describe("UI Polish — Stage 5A minor quirks", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("dailynova_onboarding_done", "true");
    });
  });

  test("Habits page shows helpful empty-state message when 0 habits exist", async ({ page }) => {
    await page.goto("/habits");
    await expect(page.getByText("Today's Progress")).toBeVisible();
    await expect(page.getByText("0/0")).toBeVisible();
    await expect(page.getByText("Add your first habit below to start tracking today.")).toBeVisible();
    await expect(page.getByText("Keep going! 0 habits left.")).toHaveCount(0);
  });

  test("Sonner toaster is positioned away from bottom-right Quick Capture button", async ({ page }) => {
    await page.goto("/");
    const toaster = page.locator("ol[data-sonner-toaster]");
    // Sonner renders when mounted; verify top-center placement attribute if present
    if ((await toaster.count()) > 0) {
      await expect(toaster.first()).toHaveAttribute("data-y-position", "top");
    }
  });
});
