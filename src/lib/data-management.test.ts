import { afterAll, afterEach, describe, expect, it } from "bun:test";
import { clearAllDailyNovaData, isDailyNovaStorageKey } from "./data-management";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const originalSessionStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
const localValues = new Map<string, string>();
const sessionValues = new Map<string, string>();

const makeStorage = (values: Map<string, string>) => ({
  get length() { return values.size; },
  key: (index: number) => Array.from(values.keys())[index] ?? null,
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => values.clear(),
});

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: makeStorage(localValues),
});
Object.defineProperty(globalThis, "sessionStorage", {
  configurable: true,
  value: makeStorage(sessionValues),
});

afterEach(() => {
  localValues.clear();
  sessionValues.clear();
});
afterAll(() => {
  if (originalLocalStorage) Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
  if (originalSessionStorage) Object.defineProperty(globalThis, "sessionStorage", originalSessionStorage);
  else Reflect.deleteProperty(globalThis, "sessionStorage");
});

describe("Daily Nova data management", () => {
  it("recognises Daily Nova-owned keys without matching unrelated site data", () => {
    expect(isDailyNovaStorageKey("dailynova_notes")).toBe(true);
    expect(isDailyNovaStorageKey("dn_widget_reminders")).toBe(true);
    expect(isDailyNovaStorageKey("daily-quotes-all")).toBe(true);
    expect(isDailyNovaStorageKey("other_app_notes")).toBe(false);
    expect(isDailyNovaStorageKey("theme")).toBe(false);
  });

  it("clears only Daily Nova local and session storage keys", async () => {
    localValues.set("dailynova_notes", "[]");
    localValues.set("daily-quotes-all", "[]");
    localValues.set("theme", "dark");
    localValues.set("other_app_notes", "keep");

    sessionValues.set("dailynova_splash_shown", "true");
    sessionValues.set("other_app_session", "keep");

    const result = await clearAllDailyNovaData();

    expect(result.failures).toHaveLength(0);
    expect(localValues.has("dailynova_notes")).toBe(false);
    expect(localValues.has("daily-quotes-all")).toBe(false);
    expect(localValues.get("theme")).toBe("dark");
    expect(localValues.get("other_app_notes")).toBe("keep");
    expect(sessionValues.has("dailynova_splash_shown")).toBe(false);
    expect(sessionValues.get("other_app_session")).toBe("keep");
  });
});
