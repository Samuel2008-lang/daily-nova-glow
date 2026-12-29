import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";

async function stabilizeForAccessibility(page: Page) {
  // Avoid sampling transient opacity/color values while page/editor entrance
  // animations are still running. Audit the final rendered UI instead.
  await page.addStyleTag({
    content: "*, *::before, *::after { animation: none !important; transition: none !important; }",
  });
}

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

const routes = [
  "/",
  "/notes",
  "/tasks",
  "/habits",
  "/timeline",
  "/diary",
  "/journal",
  "/quotes",
  "/settings",
  "/tags",
  "/search",
  "/privacy-policy",
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("dailynova_splash_shown", "true");
    localStorage.setItem("dailynova_first_launch", "false");
    // Keep time-triggered Daily Reset UI out of unrelated browser tests.
    localStorage.setItem("dailynova_reset_dismissed", new Date().toDateString());
  });
});

test("dashboard loads without an uncaught browser error", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await expect(page.locator("body")).not.toBeEmpty();
  await expect(page.getByText("Loading…")).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("body")).toContainText(/Daily Nova|Today|Tasks|Notes/i);
  expect(pageErrors).toEqual([]);
});

for (const route of routes) {
  test(`route ${route} renders app content`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("body")).not.toBeEmpty();
    await expect(page.locator("#root")).not.toBeEmpty();
    await expect(page.getByText("Loading…")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByRole("heading", { name: /page not found/i })).toHaveCount(0);
    if (route === "/") {
      const themeDiagnostics = await page.evaluate(() => {
        const sample = (selector: string) => {
          const element = document.querySelector(selector);
          if (!element) return null;
          const style = getComputedStyle(element);
          return { text: element.textContent?.trim().slice(0, 60), color: style.color, opacity: style.opacity, background: style.backgroundColor };
        };
        const root = getComputedStyle(document.documentElement);
        return {
          variables: Object.fromEntries(["--primary", "--secondary", "--accent", "--muted-foreground", "--destructive", "--destructive-foreground"].map((name) => [name, root.getPropertyValue(name).trim()])),
          secondary: sample(".text-secondary"),
          accent: sample(".text-accent"),
          muted: sample(".text-muted-foreground"),
          primary: sample(".text-primary"),
        };
      });
      console.log("A11Y_THEME_DIAGNOSTICS", JSON.stringify(themeDiagnostics));
    }
    await stabilizeForAccessibility(page);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violationSummary = accessibility.violations.map((violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`
    ).join("\n");
    expect(accessibility.violations, violationSummary).toEqual([]);
  });
}

test("mobile viewport does not create horizontal page overflow on dashboard", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await expect(page.locator("#root")).not.toBeEmpty();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport + 1);
});

test("note editor components have accessible names and support keyboard input", async ({ page }) => {
  await page.goto("/notes");
  await page.getByRole("button", { name: "New Note" }).click();

  const topic = page.getByRole("textbox", { name: "Note topic" });
  const content = page.getByRole("textbox", { name: "Note content" });
  await expect(topic).toBeVisible();
  await expect(content).toBeVisible();

  await stabilizeForAccessibility(page);
    const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const violationSummary = accessibility.violations.map((violation) =>
    `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`
  ).join("\\n");
  expect(accessibility.violations, violationSummary).toEqual([]);

  await topic.focus();
  await page.keyboard.type("Component test note");
  await content.focus();
  await page.keyboard.type("Keyboard input reaches the note editor.");
  await expect(topic).toHaveValue("Component test note");
  await expect(content).toHaveValue("Keyboard input reaches the note editor.");
});

for (const section of [
  { route: "/diary", entry: "Diary entry", tag: "Diary tag" },
  { route: "/journal", entry: "Journal entry", tag: "Journal tag" },
]) {
  test(`${section.route} editor is keyboard accessible and passes axe`, async ({ page }) => {
    await page.goto(section.route);
    await page.getByRole("button", { name: "Open today" }).click();
    const entry = page.getByRole("textbox", { name: section.entry });
    const tag = page.getByRole("textbox", { name: section.tag });
    await expect(entry).toBeVisible();
    await expect(tag).toBeVisible();

    await stabilizeForAccessibility(page);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violationSummary = accessibility.violations.map((violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")}`
    ).join("\\n");
    expect(accessibility.violations, violationSummary).toEqual([]);

    await entry.focus();
    await page.keyboard.type("Accessible editor test.");
    await expect(entry).toHaveValue("Accessible editor test.");
  });
}

test("habit creation and reminder search controls have accessible names", async ({ page }) => {
  await page.goto("/habits");
  await expect(page.getByRole("textbox", { name: "New habit" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Optional habit tag" })).toBeVisible();

  await page.goto("/tasks");
  await expect(page.getByRole("textbox", { name: "Search reminders" })).toBeVisible();
});

test("More navigation opens accessibly and navigates to Notes", async ({ page }) => {
  await page.goto("/");
  const moreButton = page.getByRole("button", { name: "Open more navigation menu" });
  await expect(moreButton).toHaveAttribute("aria-expanded", "false");
  await moreButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Close more navigation menu" })).toHaveAttribute("aria-expanded", "true");
  await page.locator("#daily-nova-more-menu").getByRole("link", { name: "Notes" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/notes");
  await expect(page.locator("#root")).not.toBeEmpty();
});

test("voice disclosure is shown before speech recognition starts, and declining stops the flow", async ({ page }) => {
  await page.addInitScript(() => {
    (window as Window & { __speechStarted?: boolean }).__speechStarted = false;
    class FakeSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "en-NG";
      onstart: (() => void) | null = null;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      start() { (window as Window & { __speechStarted?: boolean }).__speechStarted = true; }
      stop() {}
      abort() {}
    }
    const speechWindow = window as Window & {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    // Chromium may expose both APIs; the hook prefers the standard one.
    // Point both names at the fake so the test never starts real recognition.
    speechWindow.SpeechRecognition = FakeSpeechRecognition;
    speechWindow.webkitSpeechRecognition = FakeSpeechRecognition;
  });
  await page.goto("/notes");
  await page.getByRole("button", { name: "New Note" }).click();
  const dialogPromise = page.waitForEvent("dialog");
  const clickPromise = page.getByRole("button", { name: "Voice input" }).click();
  const disclosure = await dialogPromise;
  expect(disclosure.message()).toContain("Audio may be processed by that service");
  await disclosure.dismiss();
  await clickPromise;
  await expect.poll(() => page.evaluate(() => (window as Window & { __speechStarted?: boolean }).__speechStarted)).toBe(false);
});

test("accepting the voice disclosure proceeds to speech recognition", async ({ page }) => {
  await page.addInitScript(() => {
    const testWindow = window as Window & {
      __speechStarted?: boolean;
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    testWindow.__speechStarted = false;
    class FakeSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "en-NG";
      onstart: (() => void) | null = null;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      start() {
        testWindow.__speechStarted = true;
        this.onstart?.();
      }
      stop() {}
      abort() {}
    }
    Object.defineProperty(testWindow, "SpeechRecognition", {
      configurable: true,
      value: FakeSpeechRecognition,
    });
    Object.defineProperty(testWindow, "webkitSpeechRecognition", {
      configurable: true,
      value: FakeSpeechRecognition,
    });
  });
  await page.goto("/notes");
  await page.getByRole("button", { name: "New Note" }).click();
  const dialogPromise = page.waitForEvent("dialog");
  const clickPromise = page.getByRole("button", { name: "Voice input" }).click();
  const disclosure = await dialogPromise;
  expect(disclosure.message()).toContain("Audio may be processed by that service");
  await disclosure.accept();
  await clickPromise;
  await expect.poll(() => page.evaluate(() => (window as Window & { __speechStarted?: boolean }).__speechStarted)).toBe(true);
});

test("browser speech permission denial is reported to the user", async ({ page }) => {
  await page.addInitScript(() => {
    class DeniedSpeechRecognition {
      continuous = false;
      interimResults = false;
      lang = "en-NG";
      onstart: (() => void) | null = null;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((event: { error: string }) => void) | null = null;
      start() { queueMicrotask(() => this.onerror?.({ error: "not-allowed" })); }
      stop() {}
      abort() {}
    }
    const speechWindow = window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    speechWindow.SpeechRecognition = DeniedSpeechRecognition;
    speechWindow.webkitSpeechRecognition = DeniedSpeechRecognition;
  });
  await page.goto("/notes");
  await page.getByRole("button", { name: "New Note" }).click();
  const dialogPromise = page.waitForEvent("dialog");
  const clickPromise = page.getByRole("button", { name: "Voice input" }).click();
  const disclosure = await dialogPromise;
  await disclosure.accept();
  await clickPromise;
  await expect(page.getByText("Microphone denied", { exact: true })).toBeVisible();
});

test("unsupported browsers do not expose an unusable voice input control", async ({ page }) => {
  await page.addInitScript(() => {
    const speechWindow = window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    speechWindow.SpeechRecognition = undefined;
    speechWindow.webkitSpeechRecognition = undefined;
  });
  await page.goto("/notes");
  await page.getByRole("button", { name: "New Note" }).click();
  await expect(page.getByRole("button", { name: "Voice input" })).toHaveCount(0);
});

test("NDD Tasks sandbox renders real reminder tabs and filters without production task storage", async ({ page }) => {
  await page.addInitScript(() => {
    const now = new Date();
    const date = (offset: number) => {
      const value = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
      return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
    };
    const fixture = (id: string, title: string, overrides: Record<string, unknown> = {}) => ({
      id, title, memo: title, completed: false, createdAt: now.toISOString(),
      dueDate: date(0), dueTime: "23:59", enabled: true, ...overrides,
    });
    localStorage.setItem("dailynova_ndd_tasks", JSON.stringify([
      fixture("ndd-today", "NDD today fixture"),
      fixture("ndd-upcoming", "NDD upcoming fixture", { dueDate: date(1), dueTime: "09:00" }),
      fixture("ndd-missed", "NDD missed fixture", { dueDate: date(-1), dueTime: "09:00" }),
      fixture("ndd-paused", "NDD paused fixture", { dueDate: date(1), enabled: false }),
      fixture("ndd-done", "NDD completed fixture", { completed: true, completedAt: now.toISOString() }),
      fixture("ndd-unscheduled", "NDD unscheduled fixture", { dueDate: undefined, dueTime: undefined }),
    ]));
  });

  await page.goto("/__developer/tasks-sandbox");
  await expect(page.getByRole("heading", { name: "Reminders" })).toBeVisible();

  await page.getByRole("tab", { name: /Today/ }).click();
  await expect(page.getByText("NDD today fixture")).toBeVisible();
  await expect(page.getByText("NDD upcoming fixture")).toHaveCount(0);

  await page.getByRole("tab", { name: /Upcoming/ }).click();
  await expect(page.getByText("NDD upcoming fixture")).toBeVisible();

  await page.getByRole("tab", { name: /Attention/ }).click();
  await expect(page.getByText("NDD missed fixture")).toBeVisible();
  await expect(page.getByText("NDD paused fixture")).toBeVisible();
  await expect(page.getByText("NDD unscheduled fixture")).toBeVisible();

  await page.getByRole("button", { name: /^Missed/ }).click();
  await expect(page.getByText("NDD missed fixture")).toBeVisible();
  await expect(page.getByText("NDD paused fixture")).toHaveCount(0);
  await page.getByRole("button", { name: /^Paused/ }).click();
  await expect(page.getByText("NDD paused fixture")).toBeVisible();
  await page.getByRole("button", { name: /^Unscheduled/ }).click();
  await expect(page.getByText("NDD unscheduled fixture")).toBeVisible();

  await page.getByRole("tab", { name: /Done/ }).click();
  await expect(page.getByText("NDD completed fixture")).toBeVisible();

  const productionTasks = await page.evaluate(() => localStorage.getItem("dailynova_tasks"));
  expect(productionTasks).toBeNull();
});

test("NDD Tasks sandbox creates, edits, completes, reopens, pauses and deletes reminders", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("dailynova_ndd_tasks");
    localStorage.removeItem("dailynova_tasks");
  });
  await page.goto("/__developer/tasks-sandbox");

  // A developer sandbox must not be covered by normal-app modal prompts.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "New" }).click();
  const editor = page.locator('[contenteditable="true"]');
  await expect(editor).toBeVisible();
  await editor.fill("NDD created reminder");
  await page.getByRole("button", { name: "In 1 hour", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await openSavedReminderBucket(page, "dailynova_ndd_tasks", "NDD created reminder");
  await expect(page.getByText("NDD created reminder")).toBeVisible();
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);

  await page.getByText("NDD created reminder").click();
  await expect(page.getByRole("heading", { name: "Edit reminder" })).toBeVisible();
  await page.locator('[contenteditable="true"]').fill("NDD edited reminder");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("NDD edited reminder")).toBeVisible();
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Edit reminder" })).toHaveCount(0);
  await expect(page.getByText("NDD created reminder")).toHaveCount(0);

  const pauseButton = page.getByRole("switch", { name: "Pause reminder" });
  await pauseButton.click();
  // Paused reminders leave the Today bucket, so locate the control in Attention.
  await page.getByRole("tab", { name: /Attention/ }).click();
  await page.getByRole("button", { name: /^Paused/ }).click();
  await expect(page.getByText("NDD edited reminder")).toBeVisible();
  const enableButton = page.getByRole("switch", { name: "Enable reminder" });
  await expect(enableButton).toHaveAttribute("aria-checked", "false");

  await enableButton.click();
  // Restoring a reminder may place it in Today or Upcoming depending on the
  // device date/time; resolve its actual saved bucket before completing it.
  await openSavedReminderBucket(page, "dailynova_ndd_tasks", "NDD edited reminder");

  const card = page.locator(".glass").filter({ hasText: "NDD edited reminder" }).first();
  await card.getByRole("checkbox").click();
  await page.getByRole("tab", { name: /Done/ }).click();
  await expect(page.getByText("NDD edited reminder")).toBeVisible();
  await page.getByRole("button", { name: "Restore" }).click();
  await openSavedReminderBucket(page, "dailynova_ndd_tasks", "NDD edited reminder");
  await expect(page.getByText("NDD edited reminder")).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: /Delete/i }).last().click();
  await expect(page.getByText("NDD edited reminder")).toHaveCount(0);

  const storageState = await page.evaluate(() => ({
    production: localStorage.getItem("dailynova_tasks"),
    sandbox: localStorage.getItem("dailynova_ndd_tasks"),
  }));
  expect(storageState.production).toBeNull();
  expect(JSON.parse(storageState.sandbox || "[]")).toHaveLength(0);
});


test("NDD manual runner, exclusive route guard, pause release and private report export work", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.removeItem("dailynova_ndd_session_v1");
    localStorage.removeItem("dailynova_ndd_reminder_fixtures_v1");
    localStorage.removeItem("dailynova_ndd_tasks");
    localStorage.removeItem("dailynova_tasks");
  });
  await page.goto("/__developer/diagnostics");
  await expect(page.getByRole("heading", { name: "Nova Developer Diagnostics" })).toBeVisible();

  await Promise.all([
    page.waitForURL(/__developer\/habits-sandbox$/),
    page.getByRole("button", { name: "Start Phase 1 checks" }).click(),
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
  await expect(page.getByTestId("ndd-progress")).toBeVisible();
  await expect(page.getByText("Passed", { exact: true }).first()).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export NDD report/ }).click();
  const download = await downloadPromise;
  const reportPath = await download.path();
  expect(reportPath).not.toBeNull();
  const report = JSON.parse(await readFile(reportPath!, "utf8"));
  expect(report.reportType).toBe("Nova Developer Diagnostics");
  expect(report.results).toHaveLength(1);
  expect(JSON.stringify(report)).not.toContain("dailynova_tasks");
  expect(JSON.stringify(report)).not.toContain("PRIVATE_");

  // A waiting manual session retains the exclusive lock across in-app navigation.
  await page.getByRole("button", { name: "Go back" }).click();
  await expect(page).toHaveURL(/__developer\/diagnostics$/);

  // Pausing deliberately releases the lock so normal app navigation is possible.
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(page.getByRole("button", { name: "Resume session" })).toBeVisible();
  await page.getByRole("button", { name: "Go back" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");
});
