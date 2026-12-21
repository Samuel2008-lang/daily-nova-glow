/**
 * Development-only, privacy-safe recognition diagnostics.
 * Transcript text, audio, editor content and user identifiers are never retained or logged.
 */
export interface SpeechRecognitionDiagnostic {
  source: "android" | "browser";
  phase: "partial" | "final";
  stage: "provider" | "formatted" | "insertion";
  candidateCount: number;
  selectedLength: number;
  repeatedPhrasePatternCount: number;
  changedFromPrevious: boolean;
}
const MAX_EVENTS = 100;
const events: SpeechRecognitionDiagnostic[] = [];
let previousBySource: Record<string, number | undefined> = {};

function fingerprint(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Counts adjacent repeated word sequences for diagnosis only; it never edits text. */
export function countAdjacentRepeatedPhrases(value: string): number {
  const words = value.toLocaleLowerCase().match(/[\p{L}\p{N}']+/gu) ?? [];
  let count = 0;
  for (let width = 1; width <= Math.floor(words.length / 2); width += 1) {
    for (let start = 0; start + width * 2 <= words.length; start += 1) {
      let equal = true;
      for (let offset = 0; offset < width; offset += 1) {
        if (words[start + offset] !== words[start + width + offset]) { equal = false; break; }
      }
      if (equal) count += 1;
    }
  }
  return count;
}

export function recordSpeechRecognitionDiagnostic(input: {
  source: SpeechRecognitionDiagnostic["source"];
  phase: SpeechRecognitionDiagnostic["phase"];
  candidates: readonly string[];
  selected: string;
  stage?: SpeechRecognitionDiagnostic["stage"];
}): void {
  if (!import.meta.env?.DEV) return;
  const stage = input.stage ?? "provider";
  const previousKey = `${input.source}:${stage}`;
  const selectedFingerprint = fingerprint(input.selected);
  const previous = previousBySource[previousKey];
  const event: SpeechRecognitionDiagnostic = {
    source: input.source,
    phase: input.phase,
    stage,
    candidateCount: input.candidates.length,
    selectedLength: input.selected.length,
    repeatedPhrasePatternCount: countAdjacentRepeatedPhrases(input.selected),
    changedFromPrevious: previous !== selectedFingerprint,
  };
  previousBySource[previousKey] = selectedFingerprint;
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
  console.debug("[Daily Nova speech diagnostic]", event);
  if (typeof window !== "undefined") window.dispatchEvent(new Event("dailynova:speech-diagnostics-change"));
}
export function getSpeechRecognitionDiagnostics(): readonly SpeechRecognitionDiagnostic[] {
  return import.meta.env?.DEV ? [...events] : [];
}
export function clearSpeechRecognitionDiagnostics(): void {
  events.length = 0;
  previousBySource = {};
  if (typeof window !== "undefined") window.dispatchEvent(new Event("dailynova:speech-diagnostics-change"));
}
