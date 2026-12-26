import { formatSpeechText } from "../../packages/fsie/src/index";

/**
 * Backwards-compatible app export.
 * The application and tests both use FSIE's production formatter so there is
 * one implementation of punctuation, layout and capitalization behaviour.
 */
export function formatVoiceText(input: string): string {
  return formatSpeechText(input);
}
