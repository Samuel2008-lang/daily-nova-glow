/**
 * Development-only, privacy-safe recognition diagnostics.
 * Transcript text, audio, editor content and user identifiers are never retained or logged.
 */
export interface SpeechRecognitionDiagnostic {
  source: "android" | "browser";
  phase: "partial" | "final";
  candidateCount: number;
  selectedLength: number;
  repeatedPhrasePatternCount: number;
  changedFromPrevious: boolean;
}
const MAX_EVENTS = 100;
const events: SpeechRecognitionDiagnostic[] = [];
let previousBySource: Partial<Record<SpeechRecognitionDiagnostic["source"], string>> = {};

/** Counts adjacent repeated word sequences for diagnosis only; it never edits text. */
export function countAdjacentRepeatedPhrases(value: string): number {
  const words = value.toLocaleLowerCase().match(/[\\p{L}\\p{N}']+/gu) ?? [];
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
}): void {
  if (!import.meta.env?.DEV) return;
  const previous = previousBySource[input.source];
  const event: SpeechRecognitionDiagnostic = {
    source: input.source,
    phase: input.phase,
    candidateCount: input.candidates.length,
    selectedLength: input.selected.length,
    repeatedPhrasePatternCount: countAdjacentRepeatedPhrases(input.selected),
    changedFromPrevious: previous !== input.selected,
  };
  previousBySource[input.source] = input.selected;
  events.push(event);
  if (events.length > MAX_EVENTS) events.shift();
  console.debug("[Daily Nova speech diagnostic]", event);
}
export function getSpeechRecognitionDiagnostics(): readonly SpeechRecognitionDiagnostic[] {
  return import.meta.env?.DEV ? [...events] : [];
}
export function clearSpeechRecognitionDiagnostics(): void {
  events.length = 0;
  previousBySource = {};
}
