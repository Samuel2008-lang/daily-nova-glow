import { describe, expect, test } from "bun:test";
import { buildNddReport, MAX_REPORT_RESULTS } from "./report";
import { createNddSession, type NddSession } from "./session-store";

describe("NDD report allow-list", () => {
  test("exports only bounded diagnostic fields and omits arbitrary session/event details", () => {
    const session = createNddSession("manual");
    const enriched = {
      ...session,
      privateNotes: "SECRET_USER_DIARY_TEXT must never be exported",
      results: [{
        testId: "WEB-TEST-001",
        label: "Synthetic test",
        outcome: "PASS" as const,
        startedAt: "2026-12-15T00:00:00.000Z",
        finishedAt: "2026-12-15T00:00:01.000Z",
        durationMs: -5,
        evidence: ["Synthetic evidence", "x".repeat(500)],
        accidentalPersonalData: "must never be exported",
      }],
      events: [{
        type: "test-finished",
        at: "2026-12-15T00:00:01.000Z",
        detail: "SECRET_USER_DIARY_TEXT private content must never be exported",
      }],
    } as unknown as NddSession;

    const report = buildNddReport(enriched, [
      { type: "test-finished:WEB-TEST-001:PASS", at: "2026-12-15T00:00:01.000Z" },
    ], {
      generatedAt: "2026-12-15T00:00:02.000Z",
      buildMode: "development",
      platform: "test-browser",
    });
    const serialized = JSON.stringify(report);

    expect(report.results).toHaveLength(1);
    expect(report.results[0].durationMs).toBe(0);
    expect(report.results[0].evidence[1]).toHaveLength(240);
    expect(report.events[0]).toEqual({ type: "test-finished", at: "2026-12-15T00:00:01.000Z" });
    expect(serialized).not.toContain("must never be exported");
    expect(serialized).not.toContain("SECRET_USER_DIARY_TEXT");
    expect(serialized).not.toContain("accidentalPersonalData");
    expect(report.privacy).toContain("No personal notes");
  });

  test("caps report history and excludes event detail text", () => {
    const session = createNddSession("continuous");
    const enriched = {
      ...session,
      results: Array.from({ length: MAX_REPORT_RESULTS + 20 }, (_, index) => ({
        testId: `TEST-${index}`,
        label: "Bounded result",
        outcome: "PASS" as const,
        startedAt: session.createdAt,
        finishedAt: session.createdAt,
        durationMs: 1,
        evidence: [],
      })),
      events: Array.from({ length: 300 }, (_, index) => ({
        type: `event-${index}`,
        at: session.createdAt,
        detail: "do not include arbitrary details",
      })),
    } as NddSession;

    const report = buildNddReport(enriched, []);
    expect(report.results).toHaveLength(MAX_REPORT_RESULTS);
    expect(report.results[0]?.testId).toBe("TEST-20");
    expect(report.results.at(-1)?.testId).toBe(`TEST-${MAX_REPORT_RESULTS + 19}`);
    expect(report.events).toHaveLength(250);
    expect(JSON.stringify(report)).not.toContain("do not include arbitrary details");
  });
});
