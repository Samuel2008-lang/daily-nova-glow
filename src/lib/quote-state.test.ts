/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { appendSingleBonusQuote, getQuoteAtIndex, mergeQuoteCache, fallbackQuotes, getDailyFallbackQuote, toggleFavoriteQuote, readFavoriteQuotes, ensureDailyQuoteForToday, ALL_QUOTES_KEY, QUOTES_DATE_KEY, type Quote } from "./quote-state";

const daily: Quote = { text: "Daily", author: "A", category: "Purpose" };
const bonus: Quote = { text: "Bonus", author: "B", category: "Courage" };

describe("shared quote state helpers", () => {
  test("selects the same active quote for the dashboard and quotes page index", () => {
    expect(getQuoteAtIndex([daily, bonus], 1)).toEqual(bonus);
  });

  test("a completed reward appends exactly one bonus quote", () => {
    const updated = appendSingleBonusQuote([daily], bonus);
    expect(updated).toHaveLength(2);
    expect(updated[1]).toEqual(bonus);
  });
});

describe("persisted quote allowance", () => {
  test("restores all 20 saved quotes instead of truncating the session to five", () => {
    const values = new Map<string, string>();
    const saved = Array.from({ length: 20 }, (_, index) => ({
      text: "quote-" + index,
      author: "Daily Nova",
      category: "Inspiration",
    }));
    values.set(ALL_QUOTES_KEY, JSON.stringify(saved));
    values.set(QUOTES_DATE_KEY, new Date().toDateString());
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      } },
    });
    try {
      expect(ensureDailyQuoteForToday()).toHaveLength(20);
    } finally {
      Reflect.deleteProperty(globalThis, "window");
    }
  });
});

describe("local quote cache", () => {
  test("fallback library provides at least the agreed 20 quote cache target", () => {
    expect(fallbackQuotes.length).toBeGreaterThanOrEqual(20);
  });

  test("cache refill prioritizes incoming unique quotes and never exceeds 20", () => {
    const current = Array.from({ length: 15 }, (_, index) => ({ text: "old-" + index, author: "A" }));
    const incoming = Array.from({ length: 15 }, (_, index) => ({ text: "new-" + index, author: "B" }));
    const merged = mergeQuoteCache(current, incoming);
    expect(merged).toHaveLength(20);
    expect(merged[0].text).toBe("new-0");
    expect(new Set(merged.map((quote) => quote.text)).size).toBe(20);
  });

  test("daily fallback uses the full local date rather than only the day number", () => {
    expect(getDailyFallbackQuote(new Date(2026, 0, 1)).text)
      .not.toBe(getDailyFallbackQuote(new Date(2026, 1, 1)).text);
  });
});

describe("quote favourites", () => {
  test("enforces a maximum of 30 locally saved favourites", () => {
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      } },
    });
    try {
      let last = { favorites: [] as Quote[], added: false, limitReached: false };
      for (let index = 0; index < 31; index += 1) {
        last = toggleFavoriteQuote({ text: "favorite-" + index, author: "A" });
      }
      expect(readFavoriteQuotes()).toHaveLength(30);
      expect(last.limitReached).toBe(true);
    } finally {
      Reflect.deleteProperty(globalThis, "window");
    }
  });
});
