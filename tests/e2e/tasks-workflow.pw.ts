import { expect, test, type Page } from "@playwright/test";

const localDateTime = (offsetMinutes: number) => {
  const date = new Date(Date.now() + offsetMinutes * 60_000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
};

/**
 * These tests run in fresh Playwright browser contexts. Any dailynova_tasks
 * records below are synthetic test fixtures created only inside that isolated
 * browser profile; no real user's local app storage is connected or read.
 */
async function openSavedReminderBucket(page: Page, storageKey: string, title: string) {
  const isUpcoming = await page.evaluate(({ storageKey, title }) => {
    const tasks = JSON.parse(localStorage.getItem(storageKey) || "[]");
    const task = tasks.find((item: { title?: string }) => item.title === title);
    if (!task?.dueDate) return false;
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return task.dueDate > today;
  }, { storageKey, title });
  await page.getByRole("tab", { name: isUpcoming ? /Upcoming/ : /Today/ }).click();
}

async function seedSyntheticTasks(page: Page) {
  const now = new Date();
  const today = { ...localDateTime(0), time: "23:59" };
  const upcoming = localDateTime(24 * 60);
  const missed = localDateTime(-24 * 60);
  const stamp = now.toISOString();

  await page.addInitScript(({ today, upcoming, missed, stamp }) => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    localStorage.setItem("dailynova_reset_dismissed", new Date().toDateString());
    sessionStorage.setItem("dailynova_splash_shown", "true");
    localStorage.setItem("dailynova_tasks", JSON.stringify([
      { id: "e2e-today", title: "E2E today reminder", memo: "E2E today reminder", completed: false, dueDate: today.date, dueTime: today.time, enabled: true, createdAt: stamp },
      { id: "e2e-upcoming", title: "E2E upcoming reminder", memo: "E2E upcoming reminder", completed: false, dueDate: upcoming.date, dueTime: upcoming.time, enabled: true, createdAt: stamp },
      { id: "e2e-missed", title: "E2E missed reminder", memo: "E2E missed reminder", completed: false, dueDate: missed.date, dueTime: missed.time, enabled: true, createdAt: stamp },
      { id: "e2e-paused", title: "E2E paused reminder", memo: "E2E paused reminder", completed: false, dueDate: upcoming.date, dueTime: upcoming.time, enabled: false, createdAt: stamp },
      { id: "e2e-unscheduled", title: "E2E unscheduled reminder", memo: "E2E unscheduled reminder", completed: false, enabled: true, createdAt: stamp },
      { id: "e2e-done", title: "E2E completed reminder", memo: "E2E completed reminder", completed: true, completedAt: stamp, createdAt: stamp },
    ]));
  }, { today, upcoming, missed, stamp });
}

test("Tasks screen creates, edits and deletes a reminder through its visible UI", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("dailynova_first_launch", "false");
    localStorage.setItem("dailynova_reset_dismissed", new Date().toDateString());
    sessionStorage.setItem("dailynova_splash_shown", "true");
  });

  await page.goto("/tasks");
  await expect(page.getByRole("heading", { name: "Reminders" })).toBeVisible();
  await page.getByRole("button", { name: "New" }).click();

  const editor = page.locator('[contenteditable="true"][role="textbox"]');
  await expect(editor).toBeVisible();
  await editor.fill("E2E created reminder");
  await page.getByRole("button", { name: "In 1 hour", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await openSavedReminderBucket(page, "dailynova_tasks", "E2E created reminder");
  await expect(page.getByText("E2E created reminder", { exact: true })).toBeVisible();

  await page.getByText("E2E created reminder", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Edit reminder" })).toBeVisible();
  await page.locator('[contenteditable="true"][role="textbox"]').fill("E2E edited reminder");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("E2E edited reminder", { exact: true })).toBeVisible();
  await expect(page.locator('[contenteditable="true"][role="textbox"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Edit reminder" })).toHaveCount(0);
  await expect(page.getByText("E2E created reminder", { exact: true })).toHaveCount(0);

  const reminderCard = page.locator(".glass").filter({ hasText: "E2E edited reminder" }).first();
  await reminderCard.getByRole("button", { name: "Delete" }).click();
  const confirmation = page.getByRole("alertdialog");
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("E2E edited reminder", { exact: true })).toHaveCount(0);
  const storedTasks = await page.evaluate(() => JSON.parse(localStorage.getItem("dailynova_tasks") || "[]"));
  expect(storedTasks).toEqual([]);
});

test("Tasks screen tabs and Attention filters show the correct synthetic reminder groups", async ({ page }) => {
  await seedSyntheticTasks(page);
  await page.goto("/tasks");

  await expect(page.getByText("E2E today reminder", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /Upcoming/ }).click();
  await expect(page.getByText("E2E upcoming reminder", { exact: true })).toBeVisible();
  await expect(page.getByText("E2E today reminder", { exact: true })).toHaveCount(0);

  await page.getByRole("tab", { name: /Attention/ }).click();
  await expect(page.getByText("E2E missed reminder", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Missed/ }).click();
  await expect(page.getByText("E2E missed reminder", { exact: true })).toBeVisible();
  await expect(page.getByText("E2E paused reminder", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: /^Paused/ }).click();
  await expect(page.getByText("E2E paused reminder", { exact: true })).toBeVisible();
  await expect(page.getByText("E2E missed reminder", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: /^Unscheduled/ }).click();
  await expect(page.getByText("E2E unscheduled reminder", { exact: true })).toBeVisible();
  await expect(page.getByText("E2E paused reminder", { exact: true })).toHaveCount(0);

  await page.getByRole("tab", { name: /Done/ }).click();
  await expect(page.getByText("E2E completed reminder", { exact: true })).toBeVisible();
  await expect(page.getByText("E2E unscheduled reminder", { exact: true })).toHaveCount(0);
});
