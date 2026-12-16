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

  await page.getByRole("button", { name: "Start tests" }).click();
  await expect(page.getByText("1/4 tests recorded")).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText(/Session paused/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);

  await page.getByRole("button", { name: "Resume session" }).click();
  await expect(page.getByText(/Session running/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByText(/8\/8 tests recorded/)).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(1);
  await expect(page.getByText("Skipped", { exact: true })).toHaveCount(3);

  await page.getByRole("button", { name: "Reset session" }).click();
  await page.getByRole("button", { name: "Continuous", exact: true }).click();
  await page.getByRole("button", { name: "Start continuous tests" }).click();
  await expect(page.getByText("4/4 tests recorded")).toBeVisible({ timeout: 15_000 });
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

  expect(report.results).toHaveLength(4);
  expect(report.results.filter((result) => result.outcome === "NEEDS_DEVICE_TEST")).toHaveLength(2);
  expect(report.privacy).toContain("No personal notes");
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(report.events.length).toBeGreaterThan(0);
});
