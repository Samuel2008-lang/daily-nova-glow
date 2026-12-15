import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function stabilizeForAccessibility(page: Page) {
  // Avoid sampling transient opacity/color values while page/editor entrance
  // animations are still running. Audit the final rendered UI instead.
  await page.addStyleTag({
    content: "*, *::before, *::after { animation: none !important; transition: none !important; }",
  });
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
  expect(disclosure.message()).toContain("may process audio outside this device");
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
  expect(disclosure.message()).toContain("may process audio outside this device");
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