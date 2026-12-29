import type { TaskDuration, TaskRepeat } from "@/lib/storage";

type RepeatUnit = Exclude<TaskRepeat["unit"], "none">;

export interface NextRepeatOccurrence {
  date: Date;
  /** Zero-based position in the original series; the initial date is 0. */
  index: number;
}

const addOccurrence = (date: Date, unit: RepeatUnit, every: number): Date => {
  const next = new Date(date);
  switch (unit) {
    case "minute": next.setMinutes(next.getMinutes() + every); break;
    case "hour": next.setHours(next.getHours() + every); break;
    case "day": next.setDate(next.getDate() + every); break;
    case "week": next.setDate(next.getDate() + every * 7); break;
    case "month": next.setMonth(next.getMonth() + every); break;
    case "year": next.setFullYear(next.getFullYear() + every); break;
  }
  return next;
};

const approximateIntervalMs = (unit: RepeatUnit, every: number): number => {
  switch (unit) {
    case "minute": return every * 60_000;
    case "hour": return every * 3_600_000;
    case "day": return every * 86_400_000;
    case "week": return every * 604_800_000;
    case "month": return every * 2_629_746_000;
    case "year": return every * 31_556_952_000;
  }
};

/**
 * Returns the first scheduled occurrence strictly after now, plus its index
 * in the original series. Count includes the original occurrence. An until
 * date includes that whole local calendar day.
 */
export function getNextRepeatOccurrenceInfo(
  start: Date,
  repeat: TaskRepeat | undefined,
  duration: TaskDuration | undefined,
  now: Date = new Date(),
): NextRepeatOccurrence | undefined {
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(now.getTime())) return undefined;

  const count = duration?.type === "count" && Number.isFinite(duration.count) && (duration.count ?? 0) > 0
    ? Math.floor(duration.count!)
    : undefined;
  const until = duration?.type === "until" && duration.until
    ? new Date(duration.until + "T23:59:59.999")
    : undefined;
  if (until && !Number.isFinite(until.getTime())) return undefined;

  const isRepeating = !!repeat && repeat.unit !== "none";
  if (!isRepeating) {
    return start > now && (!until || start <= until)
      ? { date: new Date(start), index: 0 }
      : undefined;
  }

  const unit = repeat!.unit as RepeatUnit;
  const every = Number.isFinite(repeat!.every) ? Math.max(1, Math.floor(repeat!.every)) : 1;
  if (until && start > until) return undefined;
  if (start > now) return { date: new Date(start), index: 0 };

  if (unit === "minute" || unit === "hour" || unit === "day" || unit === "week") {
    const estimate = Math.max(0, Math.floor((now.getTime() - start.getTime()) / approximateIntervalMs(unit, every)));
    let index = estimate;
    let candidate = addOccurrence(start, unit, every * index);
    while (candidate <= now) {
      index += 1;
      candidate = addOccurrence(start, unit, every * index);
      if (index > 10_000_000) return undefined;
    }
    while (index > 0) {
      const previous = addOccurrence(start, unit, every * (index - 1));
      if (previous <= now) break;
      index -= 1;
      candidate = previous;
    }
    if (count !== undefined && index >= count) return undefined;
    if (until && candidate > until) return undefined;
    return { date: candidate, index };
  }

  // Month/year recurrences stay anchored to the original day (and month for
  // yearly schedules), clamping only in months/years that do not contain it.
  // This makes Jan 31 -> Feb 28 -> Mar 31, and Feb 29 -> Feb 28 -> Feb 29.
  const anchorDay = start.getDate();
  const anchorMonth = start.getMonth();
  const anchoredCalendarOccurrence = (step: number): Date => {
    const next = new Date(start);
    next.setDate(1);
    if (unit === "month") {
      const totalMonths = start.getFullYear() * 12 + anchorMonth + every * step;
      const targetYear = Math.floor(totalMonths / 12);
      const targetMonth = totalMonths - targetYear * 12;
      next.setFullYear(targetYear, targetMonth, 1);
    } else {
      next.setFullYear(start.getFullYear() + every * step, anchorMonth, 1);
    }
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(anchorDay, lastDay));
    return next;
  };

  let candidate = new Date(start);
  let index = 0;
  while (candidate <= now) {
    if (count !== undefined && index + 1 >= count) return undefined;
    index += 1;
    candidate = anchoredCalendarOccurrence(index);
    if (index > 100_000) return undefined;
  }
  if (until && candidate > until) return undefined;
  return { date: candidate, index };
}

export function getNextRepeatOccurrence(
  start: Date,
  repeat: TaskRepeat | undefined,
  duration: TaskDuration | undefined,
  now: Date = new Date(),
): Date | undefined {
  return getNextRepeatOccurrenceInfo(start, repeat, duration, now)?.date;
}
