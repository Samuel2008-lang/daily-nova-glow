import { describe, expect, it } from "bun:test";
import { getNextRepeatOccurrenceInfo } from "./task-occurrence";

describe("repeat occurrence calculation", () => {
  const now = new Date("2026-12-14T10:00:00");

  it("returns a future one-off occurrence without changing its date", () => {
    const start = new Date("2026-12-14T11:00:00");
    expect(getNextRepeatOccurrenceInfo(start, undefined, undefined, now)).toEqual({ date: start, index: 0 });
  });

  it("returns no occurrence for an overdue one-off reminder", () => {
    expect(getNextRepeatOccurrenceInfo(new Date("2026-12-14T09:00:00"), undefined, undefined, now)).toBeUndefined();
  });

  it("jumps a past daily reminder to its next occurrence", () => {
    const result = getNextRepeatOccurrenceInfo(
      new Date("2026-12-10T09:00:00"),
      { unit: "day", every: 1 },
      undefined,
      now,
    );
    expect(result?.date.toISOString()).toBe("2026-12-15T09:00:00.000Z");
    expect(result?.index).toBe(5);
  });

  it("preserves interval and occurrence index for old minute reminders", () => {
    const result = getNextRepeatOccurrenceInfo(
      new Date("2026-12-14T09:00:00"),
      { unit: "minute", every: 15 },
      undefined,
      now,
    );
    expect(result?.date.toISOString()).toBe("2026-12-14T10:15:00.000Z");
    expect(result?.index).toBe(5);
  });

  it("does not schedule beyond a finite occurrence count", () => {
    const start = new Date("2026-12-12T09:00:00");
    const repeat = { unit: "day" as const, every: 1 };
    expect(getNextRepeatOccurrenceInfo(start, repeat, { type: "count", count: 4 }, now)?.index).toBe(3);
    expect(getNextRepeatOccurrenceInfo(start, repeat, { type: "count", count: 4 }, new Date("2026-12-15T10:00:00"))).toBeUndefined();
  });

  it("treats the until date as inclusive through the end of that day", () => {
    const start = new Date("2026-12-13T09:00:00");
    const repeat = { unit: "day" as const, every: 1 };
    expect(getNextRepeatOccurrenceInfo(start, repeat, { type: "until", until: "2026-12-14" }, new Date("2026-12-14T08:00:00"))?.date.getDate()).toBe(14);
    expect(getNextRepeatOccurrenceInfo(start, repeat, { type: "until", until: "2026-12-14" }, new Date("2026-12-15T00:00:00"))).toBeUndefined();
  });
});

  it("keeps monthly reminders anchored to the original day across short months", () => {
    const start = new Date("2026-01-31T09:00:00");
    const repeat = { unit: "month" as const, every: 1 };
    const february = getNextRepeatOccurrenceInfo(start, repeat, undefined, new Date("2026-02-01T00:00:00"));
    const march = getNextRepeatOccurrenceInfo(start, repeat, undefined, new Date("2026-03-01T00:00:00"));
    expect(february?.date.toISOString()).toBe("2026-02-28T09:00:00.000Z");
    expect(march?.date.toISOString()).toBe("2026-03-31T09:00:00.000Z");
  });

  it("restores February 29 on leap years for yearly reminders", () => {
    const start = new Date("2024-02-29T09:00:00");
    const result = getNextRepeatOccurrenceInfo(
      start,
      { unit: "year", every: 1 },
      undefined,
      new Date("2027-03-01T00:00:00"),
    );
    expect(result?.date.toISOString()).toBe("2028-02-29T09:00:00.000Z");
    expect(result?.index).toBe(4);
  });
