import { describe, expect, it } from "bun:test";
import { getNextUpcomingTask } from "./dashboard-next-task";
import type { Task } from "./storage";

const now = new Date("2026-12-14T10:00:00");
const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: id,
  completed: false,
  createdAt: "2026-12-01T10:00:00",
  ...overrides,
});

describe("Dashboard next upcoming task", () => {
  it("chooses the earliest upcoming due task, not storage order", () => {
    const later = task("later", { dueDate: "2026-12-15", dueTime: "09:00" });
    const earlier = task("earlier", { dueDate: "2026-12-14", dueTime: "11:00" });
    expect(getNextUpcomingTask([later, earlier], now)?.id).toBe("earlier");
  });

  it("ignores completed, paused, overdue and unscheduled one-off tasks", () => {
    const result = getNextUpcomingTask([
      task("completed", { completed: true, dueDate: "2026-12-14", dueTime: "10:30" }),
      task("paused", { enabled: false, dueDate: "2026-12-14", dueTime: "10:20" }),
      task("overdue", { dueDate: "2026-12-14", dueTime: "09:00" }),
      task("unscheduled"),
      task("future", { dueDate: "2026-12-14", dueTime: "10:45" }),
    ], now);
    expect(result?.id).toBe("future");
  });

  it("uses a future snooze time instead of the original due time", () => {
    const snoozed = task("snoozed", {
      dueDate: "2026-12-14",
      dueTime: "10:15",
      snoozedUntil: "2026-12-14T12:00:00",
    });
    const normal = task("normal", { dueDate: "2026-12-14", dueTime: "11:00" });
    expect(getNextUpcomingTask([snoozed, normal], now)?.id).toBe("normal");
  });

  it("rolls a past daily reminder forward to its next occurrence", () => {
    const repeating = task("daily", {
      dueDate: "2026-12-13",
      dueTime: "09:00",
      repeat: { unit: "day", every: 1 },
    });
    expect(getNextUpcomingTask([repeating], now)?.id).toBe("daily");
  });

  it("respects a finite repeat count when finding the next occurrence", () => {
    const repeating = task("limited", {
      dueDate: "2026-12-12",
      dueTime: "09:00",
      repeat: { unit: "day", every: 1 },
      duration: { type: "count", count: 4 },
    });
    expect(getNextUpcomingTask([repeating], now)?.id).toBe("limited");
    expect(getNextUpcomingTask([repeating], new Date("2026-12-16T10:00:00"))).toBeUndefined();
  });

  it("respects the inclusive repeat-until date", () => {
    const repeating = task("until", {
      dueDate: "2026-12-13",
      dueTime: "09:00",
      repeat: { unit: "day", every: 1 },
      duration: { type: "until", until: "2026-12-14" },
    });
    expect(getNextUpcomingTask([repeating], new Date("2026-12-14T08:00:00"))?.id).toBe("until");
    expect(getNextUpcomingTask([repeating], new Date("2026-12-15T00:00:00"))).toBeUndefined();
  });

  it("returns undefined when no actionable future task exists", () => {
    expect(getNextUpcomingTask([task("past", { dueDate: "2026-12-13", dueTime: "11:00" })], now)).toBeUndefined();
  });
});
