import { describe, expect, it } from "bun:test";
import { getReminderBucket, earlyReminderLevel, isValidFutureReminder } from "./reminder-status";
import type { Task } from "./storage";

const now = new Date("2026-11-07T12:00:00");
const base: Task = { id: "1", title: "t", completed: false, createdAt: now.toISOString() };

describe("reminder buckets", () => {
  it("past one-off reminder that was not completed is missed", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-07", dueTime: "09:00" }, now)).toBe("missed");
  });
  it("later today is today", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-07", dueTime: "18:00" }, now)).toBe("today");
  });
  it("future date is upcoming", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-09", dueTime: "08:00" }, now)).toBe("upcoming");
  });
  it("completed wins over missed", () => {
    expect(getReminderBucket({ ...base, completed: true, dueDate: "2026-11-01", dueTime: "08:00" }, now)).toBe("completed");
  });
  it("disabled reminder is disabled, not missed", () => {
    expect(getReminderBucket({ ...base, enabled: false, dueDate: "2026-11-01", dueTime: "08:00" }, now)).toBe("disabled");
  });
  it("early reminder never uses the strong alarm", () => {
    expect(earlyReminderLevel()).toBe("light");
  });
  it("requires a title, date, and time in the future", () => {
    expect(isValidFutureReminder("Read", "2026-11-07", "12:01", now)).toBe(true);
    expect(isValidFutureReminder(" ", "2026-11-07", "12:01", now)).toBe(false);
    expect(isValidFutureReminder("Read", "", "12:01", now)).toBe(false);
    expect(isValidFutureReminder("Read", "2026-11-07", "11:59", now)).toBe(false);
  });
  it("buckets repeating reminders by their next due occurrence", () => {
    const task = { ...base, dueDate: "2026-11-06", dueTime: "09:00", repeat: { unit: "day" as const, every: 1 } };
    expect(getReminderBucket(task, now)).toBe("upcoming");
  });
  it("keeps a monthly reminder anchored to the original calendar day", () => {
    const task = { ...base, dueDate: "2026-01-31", dueTime: "09:00", repeat: { unit: "month" as const, every: 1 } };
    expect(getReminderBucket(task, new Date("2026-02-01T08:00:00"))).toBe("upcoming");
  });
  it("marks a repeating series missed after its finite count is exhausted", () => {
    const task = { ...base, dueDate: "2026-11-01", dueTime: "09:00", repeat: { unit: "day" as const, every: 1 }, duration: { type: "count" as const, count: 2 } };
    expect(getReminderBucket(task, new Date("2026-11-04T12:00:00"))).toBe("missed");
  });
  it("uses the snoozed time for the dashboard bucket", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-06", dueTime: "09:00", snoozedUntil: "2026-11-07T13:00:00" }, now)).toBe("today");
  });
});
