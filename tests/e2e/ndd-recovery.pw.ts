import { expect, test } from "@playwright/test";

test("paused NDD session reattaches after in-app navigation without losing progress", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("__ndd_e2e_initialized") !== "true") {
      localStorage.clear();
      sessionStorage.setItem("__ndd_e2e_initialized", "true");
    }
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });
  await page.goto("/");
  await page.evaluate(() => {
    window.history.pushState({ idx: 1 }, "", "/__developer/diagnostics");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();
  await Promise.all([
    page.waitForURL(/__developer\/habits-sandbox$/),
    page.getByRole("button", { name: "Start tests" }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "Habit Tracker" })).toBeVisible();
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect.poll(
    () => page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null");
      return session?.nextTestIndex ?? 0;
    }),
    { timeout: 25_000 },
  ).toBe(1);
  await expect.poll(
    () => page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null");
      return session?.results?.[0]?.testId ?? null;
    }),
    { timeout: 5_000 },
  ).toBe("WEB-HABITS-UI-001");
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded")).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/Session paused/)).toBeVisible();

  await page.getByRole("button", { name: "Go back" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");

  await page.evaluate(() => {
    window.history.pushState({ idx: 2 }, "", "/__developer/diagnostics");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resume session" })).toBeVisible();
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded")).toBeVisible();

  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByRole("button", { name: "Next test" })).toBeVisible();
  await page.getByRole("button", { name: "Next test" }).click();
  await expect(page.getByTestId("ndd-progress")).toContainText("2/7 tests recorded")).toBeVisible();
});

test("NDD reload recovery marks an unfinished session interrupted without inventing results", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("__ndd_e2e_initialized") !== "true") {
      localStorage.clear();
      sessionStorage.setItem("__ndd_e2e_initialized", "true");
    }
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });
  await page.goto("/__developer/diagnostics");
  await Promise.all([
    page.waitForURL(/__developer\/habits-sandbox$/),
    page.getByRole("button", { name: "Start tests" }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "Habit Tracker" })).toBeVisible();
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect.poll(
    () => page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null");
      return session?.nextTestIndex ?? 0;
    }),
    { timeout: 25_000 },
  ).toBe(1);
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded")).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Session interrupted/)).toBeVisible();
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded")).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);

  const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null"));
  expect(persisted.state).toBe("interrupted");
  expect(persisted.results).toHaveLength(1);
  expect(persisted.events.some((event: { type: string }) => event.type === "session-interrupted")).toBe(true);
});
