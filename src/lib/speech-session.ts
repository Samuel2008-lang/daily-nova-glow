/** Bounded exponential backoff for recoverable speech-provider interruptions. */
export function getSpeechRestartDelay(attempt: number): number {
  const safeAttempt = Math.max(0, Math.floor(Number.isFinite(attempt) ? attempt : 0));
  return Math.min(1200, 250 * (2 ** safeAttempt));
}
