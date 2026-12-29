export interface SpeechInsertionRange {
  start: number;
  end: number;
}

export interface SpeechInsertion {
  /** Complete editor value that the insertion helper would produce. */
  value: string;
  /** Exact range occupied by dictated text inside value. */
  insertedStart: number;
  insertedEnd: number;
  /** Text outside the dictated range; both sides must remain intact to learn. */
  prefix: string;
  suffix: string;
  transcript: string;
}

/** Build a safe insertion and retain its exact editor range for later correction learning. */
export function buildSpeechInsertion(
  currentText: string,
  transcript: string,
  range: SpeechInsertionRange,
): SpeechInsertion {
  const spoken = transcript.trim();
  if (!spoken) {
    return {
      value: currentText,
      insertedStart: 0,
      insertedEnd: 0,
      prefix: currentText,
      suffix: "",
      transcript: "",
    };
  }

  const start = Math.max(0, Math.min(currentText.length, Math.min(range.start, range.end)));
  const end = Math.max(start, Math.min(currentText.length, Math.max(range.start, range.end)));
  const before = currentText.slice(0, start);
  const after = currentText.slice(end);
  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before) && /^[\p{L}\p{N}]/u.test(spoken);
  const needsTrailingSpace = after.length > 0 && !/^\s/.test(after) && !/\s$/.test(spoken) && /^[\p{L}\p{N}]/u.test(after);
  const insertedStart = before.length + (needsLeadingSpace ? 1 : 0);
  const insertedEnd = insertedStart + spoken.length;
  const value = before + (needsLeadingSpace ? " " : "") + spoken + (needsTrailingSpace ? " " : "") + after;

  return {
    value,
    insertedStart,
    insertedEnd,
    prefix: value.slice(0, insertedStart),
    suffix: value.slice(insertedEnd),
    transcript: spoken,
  };
}

/**
 * Extract only the dictated region from the final editor value.
 * If text outside that region changed, return null and skip learning.
 */
export function extractSpeechInsertion(
  finalText: string,
  insertion: SpeechInsertion,
): string | null {
  if (!finalText.startsWith(insertion.prefix) || !finalText.endsWith(insertion.suffix)) return null;
  const end = finalText.length - insertion.suffix.length;
  if (end < insertion.prefix.length) return null;
  return finalText.slice(insertion.prefix.length, end);
}

/** Insert dictated text at the caret or selection captured when recording began. */
export function insertSpeechAtRange(
  currentText: string,
  transcript: string,
  range: SpeechInsertionRange,
): string {
  return buildSpeechInsertion(currentText, transcript, range).value;
}


/**
 * Reconcile the provider's finalized words with its latest interim hypothesis.
 * Browser engines commonly leave the last phrase interim when Stop is pressed.
 * Prefer the longer compatible hypothesis and join only when there is no overlap.
 */
export function reconcileSpeechTranscript(finalized: string, interim: string): string {
  const finalText = finalized.trim();
  const interimText = interim.trim();
  if (!finalText) return interimText;
  if (!interimText) return finalText;
  const normalize = (value: string) => value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
  const finalNormalized = normalize(finalText);
  const interimNormalized = normalize(interimText);
  if (finalNormalized === interimNormalized) return finalText;
  if (interimNormalized.startsWith(finalNormalized)) return interimText;
  if (finalNormalized.startsWith(interimNormalized)) return finalText;
  if (interimNormalized.includes(finalNormalized)) return interimText;
  if (finalNormalized.includes(interimNormalized)) return finalText;

  const finalWords = finalText.split(/\s+/);
  const interimWords = interimText.split(/\s+/);
  const maxOverlap = Math.min(finalWords.length, interimWords.length);
  for (let count = maxOverlap; count > 0; count--) {
    const left = finalWords.slice(-count).join(" ");
    const right = interimWords.slice(0, count).join(" ");
    if (normalize(left) === normalize(right)) {
      return [...finalWords, ...interimWords.slice(count)].join(" ");
    }
  }
  return finalText + " " + interimText;
}


/** Build the complete native transcript from finished pause-separated segments and the active hypothesis. */
export function buildNativeSpeechTranscript(
  completedSegments: readonly string[],
  currentHypothesis: string,
): string {
  return [...completedSegments, currentHypothesis].filter(Boolean).join(" ").trim();
}

/**
 * Native Android partialResults are complete hypotheses, not transcript deltas.
 * Always select the provider's current best hypothesis; never append successive
 * callbacks. Repeated words inside one hypothesis are deliberately preserved,
 * because text alone cannot tell a recognizer echo from intentional speech.
 */
export function selectLatestSpeechHypothesis(matches: readonly string[] | null | undefined): string {
  return (matches?.[0] ?? "").trim();
}


/** A stable, indexed Web Speech API result segment. */
export interface BrowserSpeechSegment {
  isFinal: boolean;
  transcript: string;
}

/** Apply only changed result entries; interim snapshots replace their prior value. */
export function updateBrowserSpeechSegments(
  previous: ReadonlyMap<number, BrowserSpeechSegment>,
  resultIndex: number,
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>,
): Map<number, BrowserSpeechSegment> {
  const next = new Map(previous);
  const firstChanged = Number.isFinite(resultIndex)
    ? Math.max(0, Math.min(results.length, Math.floor(resultIndex)))
    : 0;
  for (let index = firstChanged; index < results.length; index += 1) {
    const result = results[index];
    if (!result) continue;
    next.set(index, { isFinal: result.isFinal, transcript: result[0]?.transcript?.trim() ?? "" });
  }
  for (const index of next.keys()) {
    if (index >= results.length) next.delete(index);
  }
  return next;
}

/** Rebuild provider segments in order without deleting repeated words or phrases. */
export function buildBrowserSpeechTranscript(
  segments: ReadonlyMap<number, BrowserSpeechSegment>,
  completedSegments: readonly string[] = [],
): string {
  return [...completedSegments, ...[...segments.entries()]
    .sort(([left], [right]) => left - right)
    .map(([, segment]) => segment.transcript)]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Keeps Android pause-separated recognition sessions distinct.
 * A stopped event commits the current hypothesis exactly once; late partial
 * callbacks are ignored until a new session begins. Real repeated speech in a
 * later session is preserved rather than text-deduplicated.
 */
export class NativeSpeechTranscriptAccumulator {
  private completedSegments: string[] = [];
  private currentHypothesis = "";
  private active = false;

  beginSession(): void {
    if (this.active) return;
    this.currentHypothesis = "";
    this.active = true;
  }

  isActive(): boolean {
    return this.active;
  }

  updateHypothesis(hypothesis: string): boolean {
    if (!this.active) return false;
    this.currentHypothesis = hypothesis.trim();
    return true;
  }

  endSession(): boolean {
    if (!this.active) return false;
    if (this.currentHypothesis) this.completedSegments.push(this.currentHypothesis);
    this.currentHypothesis = "";
    this.active = false;
    return true;
  }

  getTranscript(): string {
    return buildNativeSpeechTranscript(this.completedSegments, this.currentHypothesis);
  }

  reset(): void {
    this.completedSegments = [];
    this.currentHypothesis = "";
    this.active = false;
  }
}
