import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { extendedGuidedNddCount, extendedNddChecklistIds } from "../../src/lib/ndd/extended-checks";

const TOTAL_TESTS = 7 + 20 + extendedNddChecklistIds.length;
const GUIDED_PROMPT_COUNT = 20 + extendedGuidedNddCount;
const EXPECTED_TEST_IDS = [
  "WEB-HABITS-UI-001", "WEB-TASKS-UI-001", "WEB-NOTES-UI-001",
  "WEB-DIARY-UI-001", "WEB-JOURNAL-UI-001",
  "WEB-DIARY-WORDCOUNT-001", "WEB-JOURNAL-WORDCOUNT-001",
  "GUIDE-APP-SEARCH-001", "GUIDE-HABITS-EDIT-001", "GUIDE-JOURNAL-COUNT-001",
  "GUIDE-JOURNAL-TAGS-001", "GUIDE-DIARY-COUNT-001", "GUIDE-DIARY-DATE-001",
  "GUIDE-NOTES-FORMAT-001", "GUIDE-NOTES-TAGS-001", "GUIDE-TASKS-CONFIG-001",
  "GUIDE-TASKS-EDIT-001", "GUIDE-TASKS-FILTERS-001", "GUIDE-TASKS-SEARCH-001",
  "GUIDE-TASKS-TABS-001", "GUIDE-VOICE-CORRECTION-001", "GUIDE-VOICE-DIARY-001",
  "GUIDE-VOICE-FORMAT-001", "GUIDE-VOICE-HABITS-001", "GUIDE-VOICE-JOURNAL-001",
  "GUIDE-VOICE-NOTES-001", "GUIDE-VOICE-PERMISSION-001",
  ...extendedNddChecklistIds,
];

test("NDD runner locks the app while active, pauses safely, stops, and exports a private report", async ({ page }) => {
  test.setTimeout(15 * 60 * 1000);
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
  await expect(page.getByText(`1/${TOTAL_TESTS} tests recorded`)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  // Manual Next must start exactly one subsequent catalog entry.
  await Promise.all([
    page.waitForURL(/__developer\/tasks-sandbox$/),
    page.getByRole("button", { name: "Next test" }).click(),
  ]);
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect(page.getByText(`2/${TOTAL_TESTS} tests recorded`)).toBeVisible({ timeout: 25_000 });

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/Session paused/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);

  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByText(/Session running/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText(`${TOTAL_TESTS}/${TOTAL_TESTS} tests recorded`)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);
  await expect(page.getByText("Skipped", { exact: true })).toHaveCount(TOTAL_TESTS - 2);

  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await page.getByRole("button", { name: "Start continuous tests" }).click();
  // CI cannot perform real human actions. Exercise the in-app guide and
  // explicitly record each manual checkpoint as skipped by the test user.
  for (let index = 0; index < GUIDED_PROMPT_COUNT; index += 1) {
    const guidedAction = page.getByRole("button", { name: "Can't complete" });
    await guidedAction.waitFor({ state: "visible", timeout: 120_000 });
    await guidedAction.click();
  }
  await expect(page.getByText(`${TOTAL_TESTS}/${TOTAL_TESTS} tests recorded`)).toBeVisible({ timeout: 120_000 });
  await expect(page.getByText(/Session completed/)).toBeVisible();
  await expect(page.getByText("Needs device test", { exact: true })).toHaveCount(11);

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

  expect(report.results).toHaveLength(TOTAL_TESTS);
  expect(report.results.map((result) => result.testId).sort()).toEqual([...EXPECTED_TEST_IDS].sort());
  expect(report.results.filter((result) => result.outcome === "NEEDS_DEVICE_TEST")).toHaveLength(11);
  expect(report.results.filter((result) => (result.testId.startsWith("GUIDE-") || extendedNddChecklistIds.includes(result.testId) && !result.testId.startsWith("AND-")) && result.outcome === "SKIPPED")).toHaveLength(GUIDED_PROMPT_COUNT);
  expect(report.results.filter((result) => result.testId.startsWith("WEB-") && result.outcome !== "PASS")).toHaveLength(0);
  expect(report.results.filter((result) => result.outcome === "FAIL")).toHaveLength(0);
  expect(report.privacy).toContain("No personal notes");
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(report.events.length).toBeGreaterThan(0);
});
