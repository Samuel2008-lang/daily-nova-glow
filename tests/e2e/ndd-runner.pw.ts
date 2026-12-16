import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("NDD runner locks the app while active, pauses safely, stops, and exports a private report", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });

  await page.goto("/__developer/diagnostics");
  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();

  // The previous session's saved mode must not override a fresh selection.
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continuous", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Step-by-step", exact: true }).click();
  await expect(page.getByRole("button", { name: "Step-by-step", exact: true })).toHaveAttribute("aria-pressed", "true");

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
  await expect(page.getByText("1/7 tests recorded")).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/Session paused/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);

  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByText(/Session running/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText(/7\/7 tests recorded/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);
  await expect(page.getByText("Skipped", { exact: true })).toHaveCount(6);

  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await page.getByRole("button", { name: "Start continuous tests" }).click();
  await expect(page.getByText("7/7 tests recorded")).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(/Session completed/)).toBeVisible();
  await expect(page.locator(".glass").filter({ hasText: "ANDROID-001" }).getByText("Needs device test", { exact: true })).toHaveCount(2);

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export NDD report" }).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  const report = JSON.parse(await readFile(path!, "utf8")) as {
    results: Array<{ testId: string; outcome: string }>;
    privacy: string;
    events: Array<{ type: string }>;
  };

  expect(report.results).toHaveLength(7);
  expect(report.results.map((result) => result.testId).sort()).toEqual([
    "ANDROID-001",
    "ANDROID-002",
    "WEB-DIARY-UI-001",
    "WEB-HABITS-UI-001",
    "WEB-JOURNAL-UI-001",
    "WEB-NOTES-UI-001",
    "WEB-TASKS-UI-001",
  ]);
  expect(report.results.filter((result) => result.outcome === "NEEDS_DEVICE_TEST")).toHaveLength(2);
  expect(report.results.filter((result) => result.testId.startsWith("WEB-") && result.outcome !== "PASS")).toHaveLength(0);
  expect(report.results.filter((result) => result.outcome === "FAIL")).toHaveLength(0);
  expect(report.privacy).toContain("No personal notes");
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(report.events.length).toBeGreaterThan(0);
});
