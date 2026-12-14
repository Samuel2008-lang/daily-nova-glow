import { storage } from "@/lib/storage";

// Personal Speech Corrections Dictionary.
// Learns how the user fixes their own transcription (e.g. "forgex" → "ForgeX",
// personal names, slang, dialect) and applies those fixes to future mic input.
// 100% on-device: IndexedDB (with localStorage fallback), no network, zero cost.

export interface SpeechCorrection {
  heard_phrase: string;    // what the engine heard (normalized, lowercase)
  corrected_phrase: string; // what the user actually wrote
  count: number;           // times the user made this same correction
  updated_at: string;
}

const DB_NAME = "dailynova_speech";
const DB_VERSION = 1;
const STORE = "speech_user_corrections";
const LS_KEY = "dailynova_speech_corrections";
const MAX_ENTRIES = 500;

// ---------- storage ----------

function idbAvailable(): boolean {
  try {
    return typeof indexedDB !== "undefined" && indexedDB !== null;
  } catch {
    return false;
  }
}

function idbGetAll(): Promise<SpeechCorrection[]> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "heard_phrase" });
        store.createIndex("count", "count");
      }
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction(STORE, "readonly");
        const store = tx.objectStore(STORE);
        const getAll = store.getAll();
        let records: SpeechCorrection[] = [];
        let settled = false;
        const fail = (error: unknown) => {
          if (settled) return;
          settled = true;
          db.close();
          reject(error instanceof Error ? error : new Error("Could not read speech corrections"));
        };

        // A request may succeed before its transaction aborts. Resolve only
        // after the complete readonly transaction has committed.
        getAll.onsuccess = () => {
          records = Array.isArray(getAll.result) ? getAll.result as SpeechCorrection[] : [];
        };
        getAll.onerror = () => fail(getAll.error || new Error("Could not read speech corrections"));
        tx.oncomplete = () => {
          if (settled) return;
          settled = true;
          db.close();
          resolve(records);
        };
        tx.onerror = () => fail(tx.error || new Error("Could not read speech corrections"));
        tx.onabort = () => fail(tx.error || new Error("Speech correction read was cancelled"));
      } catch (e) {
        db.close();
        reject(e);
      }
    };
  });
}

function idbPut(entry: SpeechCorrection): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "heard_phrase" });
        store.createIndex("count", "count");
      }
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(entry);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error("Could not save speech correction"));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error || new Error("Speech correction write was cancelled"));
        };
      } catch (e) {
        db.close();
        reject(e);
      }
    };
  });
}

const isSpeechCorrection = (value: unknown): value is SpeechCorrection =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  typeof (value as Record<string, unknown>).heard_phrase === "string" &&
  typeof (value as Record<string, unknown>).corrected_phrase === "string" &&
  typeof (value as Record<string, unknown>).count === "number" &&
  Number.isFinite((value as Record<string, unknown>).count) &&
  typeof (value as Record<string, unknown>).updated_at === "string";

const isSpeechCorrectionArray = (value: unknown): value is SpeechCorrection[] =>
  Array.isArray(value) && value.every(isSpeechCorrection);

function lsLoad(): SpeechCorrection[] {
  return storage.getJsonValue(LS_KEY, isSpeechCorrectionArray, []);
}

function lsSave(list: SpeechCorrection[]) {
  storage.setJsonValue(LS_KEY, list, isSpeechCorrectionArray);
}

// ---------- pure text helpers (also used by tests) ----------

/** Split into raw whitespace tokens, keeping original case and punctuation. */
export function tokenizeWords(text: string): string[] {
  return text.split(/\s+/).filter((w) => w.length > 0);
}

/** Comparison form of a token: lowercase letters/digits/apostrophes only. */
export function normToken(tok: string): string {
  return tok
    .toLowerCase()
    .replace(/[^a-z0-9'’]/g, "")
    .replace(/’/g, "'");
}

/** True when the only change is plain first-letter capitalization (no signal). */
export function isTrivialCaseFix(heard: string, corrected: string): boolean {
  const h = normToken(heard);
  const c = normToken(corrected);
  if (h !== c) return false;
  const lower = corrected.toLowerCase();
  return corrected === lower.charAt(0).toUpperCase() + lower.slice(1);
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Apply a dictionary to text: longest phrases first, higher counts win ties. */
export function applyCorrectionsToText(text: string, corrections: SpeechCorrection[]): string {
  if (!text || corrections.length === 0) return text;
  const sorted = [...corrections].sort((a, b) => {
    const lenDiff = b.heard_phrase.length - a.heard_phrase.length;
    if (lenDiff !== 0) return lenDiff;
    return b.count - a.count;
  });
  const valid = sorted.filter((c) => c.heard_phrase);
  if (valid.length === 0) return text;
  const map = new Map<string, string>();
  for (const c of valid) {
    const k = c.heard_phrase.toLowerCase();
    if (!map.has(k)) map.set(k, c.corrected_phrase);
  }
  // Single pass so a replacement is never re-matched by a shorter phrase.
  const re = new RegExp(
    `(?<![\\w'’])(${valid.map((c) => escapeRegex(c.heard_phrase)).join("|")})(?![\\w'’])`,
    "gi"
  );
  return text.replace(re, (m) => map.get(m.toLowerCase()) ?? m);
}

/**
 * Conservative gate for learning from an editor: only learn when the field
 * was empty before dictation and the saved text has the same word count as
 * the single dictated segment. This avoids treating pre-existing/manual text
 * as if it were a correction to the transcript.
 */
export function isSafeSpeechCorrectionCandidate(heardText: string, savedText: string, initialContent: string): boolean {
  if (initialContent.trim()) return false;
  const heard = tokenizeWords(heardText);
  const saved = tokenizeWords(savedText);
  if (heard.length === 0 || heard.length !== saved.length) return false;

  // Require at least one stable word anchor and a local correction run.
  // Equal word counts alone are not enough: a complete same-length rewrite
  // could otherwise be mislearned as a transcription correction.
  const heardNorm = heard.map(normToken);
  const savedNorm = saved.map(normToken);
  let previous = new Array(savedNorm.length + 1).fill(0);
  for (const heardWord of heardNorm) {
    const current = new Array(savedNorm.length + 1).fill(0);
    for (let j = 1; j <= savedNorm.length; j++) {
      current[j] = heardWord === savedNorm[j - 1]
        ? previous[j - 1] + 1
        : Math.max(previous[j], current[j - 1]);
    }
    previous = current;
  }

  return previous[savedNorm.length] > 0 && extractCorrections(heardText, savedText).length > 0;
}

/**
 * Diff what the mic produced against what the user actually saved and extract
 * learned phrase mappings. Word-level LCS alignment; conservative — only short
 * replaced runs (1–4 words each side) are recorded.
 */
export function extractCorrections(
  micText: string,
  editedText: string
): Array<{ heard: string; corrected: string }> {
  if (!micText || !editedText) return [];
  const mic = tokenizeWords(micText);
  const edit = tokenizeWords(editedText);
  const micN = mic.map(normToken);
  const editN = edit.map(normToken);

  // LCS table.
  const m = micN.length;
  const n = editN.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = micN[i] === editN[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  // Walk the LCS path, collecting unmatched runs between matches.
  const out: Array<{ heard: string; corrected: string }> = [];
  let i = 0;
  let j = 0;
  const flush = (mi: number, mj: number) => {
    const heardWords = mic.slice(mi, i);
    const correctedWords = edit.slice(mj, j);
    if (
      heardWords.length >= 1 &&
      heardWords.length <= 4 &&
      correctedWords.length >= 1 &&
      correctedWords.length <= 4
    ) {
      const heard = heardWords.join(" ");
      const corrected = correctedWords.join(" ");
      if (normToken(heard) && normToken(corrected) && !isTrivialCaseFix(heard, corrected)) {
        out.push({ heard, corrected });
      }
    }
  };
  let runMi = 0;
  let runMj = 0;
  while (i < m && j < n) {
    if (micN[i] === editN[j]) {
      flush(runMi, runMj);
      // Same word, different casing mid-sentence → personal name/brand.
      const heardW = mic[i].replace(/^[^\w'’]+|[^\w'’]+$/g, "");
      const corrW = edit[j].replace(/^[^\w'’]+|[^\w'’]+$/g, "");
      const sentenceStart = j === 0 || /[.!?]$/.test(edit[j - 1]);
      if (heardW && heardW !== corrW && !(sentenceStart && isTrivialCaseFix(heardW, corrW))) {
        out.push({ heard: heardW, corrected: corrW });
      }
      i++;
      j++;
      runMi = i;
      runMj = j;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  // Tail runs (end of either text).
  while (i < m && j >= n) i++;
  flush(runMi, runMj);
  return out;
}

// ---------- dictionary access ----------

let cache: SpeechCorrection[] | null = null;

export async function getSpeechCorrections(): Promise<SpeechCorrection[]> {
  if (cache) return cache;
  if (idbAvailable()) {
    try {
      cache = await idbGetAll();
      return cache;
    } catch {
      /* fall through to localStorage */
    }
  }
  cache = lsLoad();
  return cache;
}

/** Record (or reinforce) a learned correction. Returns true when newly learned. */
export async function recordSpeechCorrection(heard: string, corrected: string): Promise<boolean> {
  const key = heard.toLowerCase().trim();
  if (!key || !corrected.trim()) return false;
  const list = await getSpeechCorrections();
  const existing = list.find((c) => c.heard_phrase === key);
  if (existing) {
    // Only store the newest phrasing when it actually differs.
    if (existing.corrected_phrase === corrected) {
      existing.count += 1;
      existing.updated_at = new Date().toISOString();
      await persist(existing, false);
      return false;
    }
    existing.corrected_phrase = corrected;
    existing.count += 1;
    existing.updated_at = new Date().toISOString();
    await persist(existing, false);
    return false;
  }
  const entry: SpeechCorrection = {
    heard_phrase: key,
    corrected_phrase: corrected,
    count: 1,
    updated_at: new Date().toISOString(),
  };
  if (list.length >= MAX_ENTRIES) {
    // Drop the least-reinforced entries to make room.
    list.sort((a, b) => b.count - a.count);
    list.length = MAX_ENTRIES - 1;
  }
  list.push(entry);
  await persist(entry, true);
  return true;
}

async function persist(entry: SpeechCorrection, isNew: boolean) {
  cache = null; // invalidate so the next read sees the update
  if (idbAvailable()) {
    try {
      if (isNew && lsLoad().length > 0) {
        // Migrate any fallback data into IndexedDB once it works.
        for (const old of lsLoad()) {
          try {
            await idbPut(old);
          } catch {
            /* ignore */
          }
        }
        try {
          localStorage.removeItem(LS_KEY);
        } catch {
          /* ignore */
        }
      }
      await idbPut(entry);
      return;
    } catch {
      /* fall through */
    }
  }
  const list = lsLoad();
  const idx = list.findIndex((c) => c.heard_phrase === entry.heard_phrase);
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  lsSave(list);
}

/** Run the learned dictionary over a fresh transcript. */
export async function applySpeechCorrections(text: string): Promise<string> {
  if (!text) return text;
  const corrections = await getSpeechCorrections();
  if (!corrections.length) return text;
  return applyCorrectionsToText(text, corrections);
}

/** Forget everything the user taught (used by Settings data controls). */
export async function clearSpeechCorrections(): Promise<void> {
  cache = [];
  if (idbAvailable()) {
    try {
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE)) {
            const store = db.createObjectStore(STORE, { keyPath: "heard_phrase" });
            store.createIndex("count", "count");
          }
        };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction(STORE, "readwrite");
          tx.objectStore(STORE).clear();
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => {
            db.close();
            reject(tx.error);
          };
        };
      });
    } catch {
      /* fall through */
    }
  }
  try {
    localStorage.removeItem(LS_KEY);
    storage.clearReadIssue(LS_KEY);
  } catch {
    /* Preserve the original fallback data if removal is unavailable. */
  }
}
