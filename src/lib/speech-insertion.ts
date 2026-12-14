export interface SpeechInsertionRange {
  start: number;
  end: number;
}

/** Insert dictated text at the caret or selection captured when recording began. */
export function insertSpeechAtRange(
  currentText: string,
  transcript: string,
  range: SpeechInsertionRange,
): string {
  const spoken = transcript.trim();
  if (!spoken) return currentText;

  const start = Math.max(0, Math.min(currentText.length, Math.min(range.start, range.end)));
  const end = Math.max(start, Math.min(currentText.length, Math.max(range.start, range.end)));
  const before = currentText.slice(0, start);
  const after = currentText.slice(end);
  const needsLeadingSpace = before.length > 0 && !/\s$/.test(before) && /^[\p{L}\p{N}]/u.test(spoken);
  const needsTrailingSpace = after.length > 0 && !/^\s/.test(after) && /[\p{L}\p{N}]$/u.test(spoken) && /^[\p{L}\p{N}]/u.test(after);

  return before + (needsLeadingSpace ? " " : "") + spoken + (needsTrailingSpace ? " " : "") + after;
}
