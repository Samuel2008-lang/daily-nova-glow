/**
 * Nova Developer Diagnostics (NDD) session persistence.
 *
 * This module owns a dedicated localStorage key. It must never import or call
 * the production app storage layer and must never persist user productivity data.
 */

export type NddOutcome =
  | "PASS"
  | "FAIL"
  | "NEEDS_DEVICE_TEST"
  | "SKIPPED"
  | "STOPPED_BY_USER"
  | "INTERRUPTED";

export type NddSessionState =
  | "idle"
  | "preparing"
  | "running"
  | "waiting"
  | "paused"
  | "stopping"
  | "completed"
  | "interrupted"
  | "failed";

export type NddTestResult = {
  testId: string;
  label: string;
  outcome: NddOutcome;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  evidence: string[];
  errorCode?: string;
};

export type NddEvent = {
  type: string;
  at: string;
  testId?: string;
  detail?: string;
};

export type NddSession = {
  schemaVersion: 1;
  sessionId: string;
  mode: "manual" | "continuous";
  /** Active staged test group; absent only on sessions created by older NDD builds. */
  suiteId?: string;
  suiteLabel?: string;
  suiteTestCount?: number;
  /** Phase order for a continuous five-phase run, retained for process-death recovery. */
  cyclePhaseOrder?: string[];
  state: NddSessionState;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  finishedAt?: string;
  currentTestId?: string;
  nextTestIndex: number;
  results: NddTestResult[];
  events: NddEvent[];
  stopReason?: "user" | "error" | "completed";
};

const SESSION_KEY = "dailynova_ndd_session_v1";
export const NDD_SESSION_CHANGE_EVENT = "dailynova:ndd-session-change";
const MAX_EVENTS = 250;
const MAX_EVIDENCE_PER_RESULT = 20;

const nowIso = () => new Date().toISOString();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isSession = (value: unknown): value is NddSession => {
  if (!isRecord(value)) return false;
  return value.schemaVersion === 1
    && typeof value.sessionId === "string"
    && (value.mode === "manual" || value.mode === "continuous")
    && typeof value.state === "string"
    && typeof value.createdAt === "string"
    && typeof value.updatedAt === "string"
    && typeof value.nextTestIndex === "number"
    && (value.cyclePhaseOrder === undefined || (Array.isArray(value.cyclePhaseOrder) && value.cyclePhaseOrder.every((phase) => typeof phase === "string")))
    && Array.isArray(value.results)
    && Array.isArray(value.events);
};

const safeStorage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

export const createNddSession = (mode: NddSession["mode"]): NddSession => {
  const timestamp = nowIso();
  return {
    schemaVersion: 1,
    sessionId: `ndd-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    mode,
    state: "preparing",
    createdAt: timestamp,
    updatedAt: timestamp,
    nextTestIndex: 0,
    results: [],
    events: [{ type: "session-created", at: timestamp, detail: "NDD session created." }],
  };
};

export const loadNddSession = (): NddSession | null => {
  const storage = safeStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const saveNddSession = (session: NddSession): boolean => {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    const next: NddSession = {
      ...session,
      updatedAt: nowIso(),
      events: session.events.slice(-MAX_EVENTS),
      results: session.results.map((result) => ({
        ...result,
        evidence: result.evidence.slice(0, MAX_EVIDENCE_PER_RESULT),
      })),
    };
    storage.setItem(SESSION_KEY, JSON.stringify(next));
    if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
      window.dispatchEvent(new CustomEvent(NDD_SESSION_CHANGE_EVENT, { detail: { state: next.state } }));
    }
    return true;
  } catch {
    return false;
  }
};

export const appendNddEvent = (
  session: NddSession,
  event: Omit<NddEvent, "at"> & { at?: string },
): NddSession => ({
  ...session,
  updatedAt: nowIso(),
  events: [...session.events, { ...event, at: event.at ?? nowIso() }].slice(-MAX_EVENTS),
});

export const appendNddResult = (session: NddSession, result: NddTestResult): NddSession => ({
  ...session,
  updatedAt: nowIso(),
  currentTestId: undefined,
  nextTestIndex: session.nextTestIndex + 1,
  results: [...session.results, { ...result, evidence: result.evidence.slice(0, MAX_EVIDENCE_PER_RESULT) }],
});

export const markNddSessionInterrupted = (session: NddSession): NddSession => {
  if (["completed", "failed", "interrupted"].includes(session.state)) return session;
  const timestamp = nowIso();
  return {
    ...appendNddEvent(session, {
      type: "session-interrupted",
      at: timestamp,
      testId: session.currentTestId,
      detail: "The previous NDD session did not finish normally. No test outcome was inferred.",
    }),
    state: "interrupted",
    finishedAt: timestamp,
    currentTestId: undefined,
    results: session.results,
  };
};

export const clearNddSession = (): boolean => {
  const storage = safeStorage();
  if (!storage) return false;
  try {
    storage.removeItem(SESSION_KEY);
    if (typeof window !== "undefined" && typeof CustomEvent !== "undefined") {
      window.dispatchEvent(new CustomEvent(NDD_SESSION_CHANGE_EVENT, { detail: { state: "idle" } }));
    }
    return true;
  } catch {
    return false;
  }
};

export const NDD_SESSION_STORAGE_KEY = SESSION_KEY;

export const isNddExclusiveModeActive = (): boolean => {
  const session = loadNddSession();
  return Boolean(session && ["preparing", "running", "waiting", "stopping"].includes(session.state));
};
