import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const PHASE_ONE_TEST_IDS = [
  "WEB-HABITS-UI-001",
  "WEB-TASKS-UI-001",
  "WEB-NOTES-UI-001",
  "WEB-DIARY-UI-001",
  "WEB-JOURNAL-UI-001",
  "WEB-DIARY-WORDCOUNT-001",
  "WEB-JOURNAL-WORDCOUNT-001",
];

test("NDD Phase 1 runs only seven automated visible web checks and exports a private report", async ({ page }) => {
  test.setTimeout(10 * 60 * 1000);
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });

  await page.goto("/__developer/diagnostics");
  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();
  await expect(page.getByText("231 catalogued tests")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Phase 1 — Automated visible web checks" })).toBeVisible();
  await expect(page.getByText("Phase 2 — Original guided checks")).toBeVisible();
  await expect(page.getByText("Phase 3 — Additional guided checks")).toBeVisible();
  await expect(page.getByText("Phase 4 — Android device checks")).toBeVisible();

  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continuous", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Step-by-step", exact: true }).click();
  await expect(page.getByRole("button", { name: "Step-by-step", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Step-by-step runs two entries; stopping must not enter another phase.
  await Promise.all([
    page.waitForURL(/__developer\/habits-sandbox$/),
    page.getByRole("button", { name: "Start tests" }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "Habit Tracker" })).toBeVisible();
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect.poll(
    () => page.evaluate(() => {
      const session = JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null");
      return {
        nextTestIndex: session?.nextTestIndex ?? 0,
        firstResultId: session?.results?.[0]?.testId ?? null,
      };
    }),
    { timeout: 25_000 },
  ).toEqual({ nextTestIndex: 1, firstResultId: "WEB-HABITS-UI-001" });
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded")).toBeVisible({ timeout: 25_000 });

  await Promise.all([
    page.waitForURL(/__developer\/tasks-sandbox$/),
    page.getByRole("button", { name: "Next test" }).click(),
  ]);
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect(page.getByTestId("ndd-progress")).toContainText("2/7 tests recorded")).toBeVisible({ timeout: 25_000 });

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/Session paused/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);
  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByText(/Session running/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByTestId("ndd-progress")).toContainText("7/7 tests recorded")).toBeVisible();
  await expect(page.getByText("Skipped", { exact: true })).toHaveCount(5);

  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await page.getByRole("button", { name: "Start continuous tests" }).click();
  await expect(page.getByTestId("ndd-progress")).toContainText("7/7 tests recorded")).toBeVisible({ timeout: 240_000 });
  await expect(page.getByText(/Session completed/)).toBeVisible({ timeout: 240_000 });
  await expect(page.locator("nav")).toHaveCount(1);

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
  expect(report.results.map((result) => result.testId)).toEqual(PHASE_ONE_TEST_IDS);
  expect(report.results.every((result) => result.outcome === "PASS")).toBe(true);
  expect(report.privacy).toContain("No personal notes");
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(report.events.length).toBeGreaterThan(0);
});
