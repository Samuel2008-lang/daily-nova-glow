import type { NddSession } from "./session-store";

export type NddRuntimeEvent = { type: string; at: string };

/** Maximum number of diagnostic results retained in an exported report. */
export const MAX_REPORT_RESULTS = 250;

export interface NddReport {
  product: "Daily Nova";
  reportType: "Nova Developer Diagnostics";
  schemaVersion: 1;
  generatedAt: string;
  appVersion: string;
  buildMode: string;
  platform: string;
  results: Array<{
    testId: string;
    label: string;
    outcome: NddSession["results"][number]["outcome"];
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    evidence: string[];
    errorCode?: string;
  }>;
  events: Array<{ type: string; at: string; testId?: string }>;
  session: {
    sessionId: string;
    mode: NddSession["mode"];
    state: NddSession["state"];
    createdAt: string;
    startedAt?: string;
    finishedAt?: string;
    stopReason?: NddSession["stopReason"];
  };
  privacy: string;
}

/**
 * Builds a strict allow-list report. Arbitrary session properties and event
 * details are intentionally omitted so accidental personal content cannot
 * leak through a future diagnostic event.
 */
export const buildNddReport = (
  session: NddSession,
  runtimeEvents: NddRuntimeEvent[],
  options: { generatedAt?: string; appVersion?: string; buildMode?: string; platform?: string } = {},
): NddReport => ({
  product: "Daily Nova",
  reportType: "Nova Developer Diagnostics",
  schemaVersion: 1,
  generatedAt: options.generatedAt ?? new Date().toISOString(),
  appVersion: options.appVersion ?? "1.2.0",
  buildMode: options.buildMode ?? "unknown",
  platform: options.platform ?? "unknown",
  results: session.results.slice(-MAX_REPORT_RESULTS).map((result) => ({
    testId: result.testId.slice(0, 80),
    label: result.label.slice(0, 160),
    outcome: result.outcome,
    startedAt: result.startedAt,
    finishedAt: result.finishedAt,
    durationMs: Math.max(0, Math.min(result.durationMs, 24 * 60 * 60 * 1000)),
    evidence: result.evidence.slice(0, 20).map((item) => item.slice(0, 240)),
    ...(result.errorCode ? { errorCode: result.errorCode.slice(0, 80) } : {}),
  })),
  events: [
    ...session.events.map((event) => ({
      type: event.type.slice(0, 80),
      at: event.at,
      ...(event.testId ? { testId: event.testId.slice(0, 80) } : {}),
    })),
    ...runtimeEvents.map((event) => ({
      type: event.type.slice(0, 80),
      at: event.at,
    })),
  ].slice(-250),
  session: {
    sessionId: session.sessionId.slice(0, 100),
    mode: session.mode,
    state: session.state,
    createdAt: session.createdAt,
    ...(session.startedAt ? { startedAt: session.startedAt } : {}),
    ...(session.finishedAt ? { finishedAt: session.finishedAt } : {}),
    ...(session.stopReason ? { stopReason: session.stopReason } : {}),
  },
  privacy: "No personal notes, tasks, habits, diary entries, journal entries, location labels or attachments are included. Reports are exported only when requested.",
});
