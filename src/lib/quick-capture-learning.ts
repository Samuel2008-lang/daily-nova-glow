import { storage } from "@/lib/storage";

// Local on-device learning for Quick Capture auto-detection.
// Stores user corrections (text → chosen type) and uses them to bias future
// classification. 100% offline, no network calls, fully zero-cost.

export type EntryType = "note" | "task" | "diary" | "journal" | "habit";

interface LearningRecord {
  text: string;          // original text user wrote
  predicted: EntryType;  // what local rules picked
  chosen: EntryType;     // what the user actually selected
  at: string;
}

interface KeywordWeights {
  // word → { type → score }
  [word: string]: Partial<Record<EntryType, number>>;
}

interface PhraseRule {
  text: string;
  chosen: EntryType;
  at: string;
}

const RECORDS_KEY = "dailynova_quickcapture_corrections";
const WEIGHTS_KEY = "dailynova_quickcapture_keyword_weights";
const PHRASE_RULES_KEY = "dailynova_quickcapture_phrase_rules";
const MAX_RECORDS = 200;
const STOP_WORDS = new Set([
  "a","an","the","and","or","but","is","am","are","was","were","be","been","being",
  "i","you","he","she","it","we","they","me","my","your","his","her","our","their",
  "to","of","in","on","at","for","with","by","from","as","that","this","these","those",
  "do","does","did","have","has","had","can","could","will","would","should","may","might",
  "so","if","then","than","not","no","yes",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

const ENTRY_TYPES = new Set<EntryType>(["note", "task", "diary", "journal", "habit"]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLearningRecord = (value: unknown): value is LearningRecord =>
  isObject(value) &&
  typeof value.text === "string" &&
  typeof value.predicted === "string" && ENTRY_TYPES.has(value.predicted as EntryType) &&
  typeof value.chosen === "string" && ENTRY_TYPES.has(value.chosen as EntryType) &&
  typeof value.at === "string";

const isLearningRecordArray = (value: unknown): value is LearningRecord[] =>
  Array.isArray(value) && value.every(isLearningRecord);

const isPhraseRule = (value: unknown): value is PhraseRule =>
  isObject(value) &&
  typeof value.text === "string" &&
  typeof value.chosen === "string" && ENTRY_TYPES.has(value.chosen as EntryType) &&
  typeof value.at === "string";

const isPhraseRuleArray = (value: unknown): value is PhraseRule[] =>
  Array.isArray(value) && value.every(isPhraseRule);

const isKeywordWeights = (value: unknown): value is KeywordWeights => {
  if (!isObject(value)) return false;
  return Object.values(value).every((scores) =>
    isObject(scores) && Object.entries(scores).every(([type, score]) =>
      ENTRY_TYPES.has(type as EntryType) && typeof score === "number" && Number.isFinite(score)
    )
  );
};

function loadRecords(): LearningRecord[] {
  return storage.getJsonValue(RECORDS_KEY, isLearningRecordArray, []);
}

function loadWeights(): KeywordWeights {
  return storage.getJsonValue(WEIGHTS_KEY, isKeywordWeights, {});
}

function saveWeights(weights: KeywordWeights) {
  storage.setJsonValue(WEIGHTS_KEY, weights, isKeywordWeights);
}

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\\s]/g, " ").replace(/\\s+/g, " ").trim();
}

function loadPhraseRules(): PhraseRule[] {
  return storage.getJsonValue(PHRASE_RULES_KEY, isPhraseRuleArray, []);
}

/** Save a correction; reinforce keywords toward `chosen`, weaken toward `predicted`. */
export function recordCorrection(text: string, predicted: EntryType, chosen: EntryType) {
  if (predicted === chosen) return;
  const normalizedText = normalizeText(text).slice(0, 500);
  if (!normalizedText) return;

  // Append to records (bounded)
  const records = loadRecords();
  records.push({ text: text.slice(0, 500), predicted, chosen, at: new Date().toISOString() });
  if (records.length > MAX_RECORDS) records.splice(0, records.length - MAX_RECORDS);
  storage.setJsonValue(RECORDS_KEY, records, isLearningRecordArray);

  // Exact/near repeat memory so corrections work immediately on the same kind of prompt.
  const rules = loadPhraseRules().filter((r) => r.text !== normalizedText);
  rules.push({ text: normalizedText, chosen, at: new Date().toISOString() });
  if (rules.length > MAX_RECORDS) rules.splice(0, rules.length - MAX_RECORDS);
  storage.setJsonValue(PHRASE_RULES_KEY, rules, isPhraseRuleArray);

  // Update keyword weights
  const weights = loadWeights();
  const tokens = Array.from(new Set(tokenize(text)));
  for (const tok of tokens) {
    const entry = weights[tok] || {};
    entry[chosen] = (entry[chosen] || 0) + 1;
    entry[predicted] = Math.max(0, (entry[predicted] || 0) - 0.5);
    weights[tok] = entry;
  }
  saveWeights(weights);
}

/** Score each type based on learned keyword weights. Returns null if no learning yet. */
export function suggestFromLearning(text: string): EntryType | null {
  const normalizedText = normalizeText(text);
  const phraseMatch = loadPhraseRules()
    .slice()
    .reverse()
    .find((r) => normalizedText === r.text || (normalizedText.length > 12 && (normalizedText.includes(r.text) || r.text.includes(normalizedText))));
  if (phraseMatch) return phraseMatch.chosen;

  const weights = loadWeights();
  if (Object.keys(weights).length === 0) return null;

  const tokens = tokenize(text);
  if (tokens.length === 0) return null;

  const scores: Record<EntryType, number> = { note: 0, task: 0, diary: 0, journal: 0, habit: 0 };
  let matched = 0;
  for (const tok of tokens) {
    const w = weights[tok];
    if (!w) continue;
    matched++;
    (Object.keys(w) as EntryType[]).forEach((t) => {
      scores[t] += w[t] || 0;
    });
  }

  // A single strong learned keyword should be enough; otherwise require a clear winner.
  if (matched < 1) return null;
  const sorted = (Object.entries(scores) as [EntryType, number][]).sort((a, b) => b[1] - a[1]);
  if (sorted[0][1] <= 0) return null;
  if (sorted[0][1] < 1.5 && sorted[0][1] - sorted[1][1] < 1) return null;
  return sorted[0][0];
}

export function getCorrectionRecords(): LearningRecord[] {
  return loadRecords();
}

export function clearLearning() {
  for (const key of [RECORDS_KEY, WEIGHTS_KEY, PHRASE_RULES_KEY]) {
    try {
      localStorage.removeItem(key);
      storage.clearReadIssue(key);
    } catch {
      /* Preserve the original value if removal is unavailable. */
    }
  }
}
