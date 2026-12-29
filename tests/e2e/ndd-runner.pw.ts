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

test("Continuous NDD completes Phase 1, pauses for guided input, and exports a private report", async ({ page }) => {
  test.setTimeout(10 * 60 * 1000);
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });

  await page.goto("/__developer/diagnostics");
  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();
  await expect(page.getByText("231 catalogued tests")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Phase 1 — Automated visible app checks" })).toBeVisible();
  await expect(page.getByText("Phase 2 — Remaining original guided checks")).toBeVisible();
  await expect(page.getByText("Phase 3 — Additional guided checks")).toBeVisible();
  await expect(page.getByText("Phase 4 — Android device checks")).toBeVisible();

  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await expect(page.getByRole("button", { name: "Continuous", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Step-by-step", exact: true }).click();
  await expect(page.getByRole("button", { name: "Step-by-step", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Step-by-step runs two entries; stopping must not enter another phase.
  await Promise.all([
    page.waitForURL(/__developer\/habits-sandbox$/),
    page.getByRole("button", { name: "Start Phase 1 checks" }).click(),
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
  await expect(page.getByTestId("ndd-progress")).toContainText("1/7 tests recorded", { timeout: 25_000 });

  await Promise.all([
    page.waitForURL(/__developer\/tasks-sandbox$/),
    page.getByRole("button", { name: "Next test" }).click(),
  ]);
  await page.waitForURL(/__developer\/diagnostics$/);
  await expect(page.getByTestId("ndd-progress")).toContainText("2/7 tests recorded", { timeout: 25_000 });

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/paused/i)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);
  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByText(/running/i)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByTestId("ndd-progress")).toContainText("7/7 tests recorded");
  await expect(page.getByText("Skipped", { exact: true })).toHaveCount(5);

  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await page.getByRole("button", { name: "Start Phase 1 checks" }).click();
  // Continuous mode completes the seven automated Phase 1 checks, advances
  // into Phase 2, then pauses at its first guided check for user interaction.
  await expect(page.getByTestId("ndd-progress")).toContainText("7/231 tests recorded", { timeout: 240_000 });
  await expect(page.getByTestId("ndd-progress")).toContainText(/waiting/i, { timeout: 240_000 });
  // Keep the guided check screen exclusive until its required interaction is submitted.
  await expect(page.locator("nav")).toHaveCount(0);
  const waitingSession = await page.evaluate(() => JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null"));
  expect(waitingSession.state).toBe("waiting");
  expect(waitingSession.nextTestIndex).toBe(7);
  expect(waitingSession.currentTestId).toBeTruthy();
  expect(waitingSession.results).toHaveLength(7);
  expect(waitingSession.results.every((result: { outcome: string }) => result.outcome === "PASS")).toBe(true);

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

  // Export is available while the continuous cycle is safely paused at
  // the first guided check; it contains completed results, not fabricated ones.
  expect(report.results).toHaveLength(7);
  expect(report.results.map((result) => result.testId)).toEqual(PHASE_ONE_TEST_IDS);
  expect(report.results.every((result) => result.outcome === "PASS")).toBe(true);
  expect(report.privacy).toContain("No personal notes");
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(report.events.length).toBeGreaterThan(0);
});


test("Stage 5A unlocks after Phase 1 and prompts the user for a voice check", async ({ page }) => {
  const seedTime = new Date().toISOString();
  await page.addInitScript(({ testIds, timestamp }: { testIds: string[]; timestamp: string }) => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    sessionStorage.setItem("dailynova_splash_shown", "true");
    const results = testIds.map((testId) => ({
      testId,
      label: testId,
      outcome: "PASS",
      startedAt: timestamp,
      finishedAt: timestamp,
      durationMs: 0,
      evidence: ["Synthetic Playwright Phase 1 fixture."],
    }));
    localStorage.setItem("dailynova_ndd_session_v1", JSON.stringify({
      schemaVersion: 1,
      sessionId: "ndd-stage5a-playwright-seed",
      mode: "manual",
      suiteId: "phase-1-automated-web",
      suiteLabel: "Phase 1 — Automated visible app checks",
      suiteTestCount: 7,
      state: "completed",
      createdAt: timestamp,
      updatedAt: timestamp,
      startedAt: timestamp,
      finishedAt: timestamp,
      nextTestIndex: 7,
      results,
      events: [{ type: "session-created", at: timestamp, detail: "Synthetic Playwright fixture." }],
      stopReason: "completed",
    }));
  }, { testIds: PHASE_ONE_TEST_IDS, timestamp: seedTime });

  await page.goto("/__developer/diagnostics");
  await expect(page.getByRole("button", { name: "Start Stage 5A voice checks" })).toBeVisible();
  await page.getByRole("button", { name: "Start Stage 5A voice checks" }).click();
  await expect(page).toHaveURL(/__developer\/notes-sandbox$/);
  await expect(page.getByRole("heading", { name: "Microphone control availability" })).toBeVisible();
  await expect(page.getByText(/NDD guided check · VOI-001/)).toBeVisible();

  const activeSession = await page.evaluate(() => JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null"));
  expect(activeSession.suiteId).toBe("stage-5a-voice");
  expect(activeSession.currentTestId).toBe("VOI-001");
  expect(activeSession.results).toHaveLength(7);
  expect(activeSession.results.every((result: { outcome: string }) => result.outcome === "PASS")).toBe(true);

  await expect(page.getByRole("button", { name: "Dictate feedback" })).toBeVisible();
  await page.getByRole("button", { name: "Pause & leave testing" }).click();
  await expect(page.locator("nav")).toHaveCount(1);
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Resume pending NDD check" })).toBeVisible();
  await page.getByRole("button", { name: "Resume pending NDD check" }).click();
  await expect(page).toHaveURL(/__developer\/notes-sandbox$/);
  await expect(page.getByText(/NDD guided check · VOI-001/)).toBeVisible();

  // Resuming must push a route entry, not replace Home. Browser Back should
  // therefore return to Home with the pending check still available.
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Resume pending NDD check" })).toBeVisible();
  await page.getByRole("button", { name: "Resume pending NDD check" }).click();
  await expect(page).toHaveURL(/__developer\/notes-sandbox$/);
  await expect(page.getByText(/NDD guided check · VOI-001/)).toBeVisible();

  await page.getByRole("button", { name: "Can't complete" }).click();
  await expect(page).toHaveURL(/__developer\/diagnostics$/);
  await expect(page.getByTestId("ndd-progress")).toContainText("1/49 tests recorded");
  const finishedSession = await page.evaluate(() => JSON.parse(localStorage.getItem("dailynova_ndd_session_v1") || "null"));
  expect(finishedSession.suiteId).toBe("stage-5a-voice");
  expect(finishedSession.nextTestIndex).toBe(1);
  expect(finishedSession.results).toHaveLength(8);
  expect(finishedSession.results[7].testId).toBe("VOI-001");
  expect(finishedSession.results[7].outcome).toBe("SKIPPED");
});
