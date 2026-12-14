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
  it("keeps a repeating reminder due earlier today in today's list", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-07", dueTime: "09:00", repeat: { unit: "day", every: 1 } }, now)).toBe("today");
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
    expect(isValidFutureReminder("Read", "2026-02-31", "12:01", now)).toBe(false);
    expect(isValidFutureReminder("Read", "2026-11-07", "24:00", now)).toBe(false);
  });
  it("uses the snoozed time for the dashboard bucket", () => {
    expect(getReminderBucket({ ...base, dueDate: "2026-11-06", dueTime: "09:00", snoozedUntil: "2026-11-07T13:00:00" }, now)).toBe("today");
  });
});
