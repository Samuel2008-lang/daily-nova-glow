/**
 * ForgeX Speech Intelligence Engine (FSIE)
 *
 * Deterministic, local, text-in/text-out processing.
 * This package does not capture audio, perform speech recognition, access storage,
 * make network requests, load models, or learn from user content.
 */

export interface FSIECorrection {
  /** Exact phrase produced by a recognition engine (case-insensitive match). */
  heard: string;
  /** User-approved replacement phrase. */
  replacement: string;
}

export interface FSIEOptions {
  /** Explicitly supplied user-approved corrections. */
  corrections?: readonly FSIECorrection[];
  /** Apply punctuation, layout, spacing and capitalization rules. Defaults to true. */
  format?: boolean;
}

export interface FSIEAppliedCorrection {
  heard: string;
  replacement: string;
}

export interface FSIEResult {
  text: string;
  /** Only corrections that actually matched the input are listed. */
  appliedCorrections: FSIEAppliedCorrection[];
}

function formatText(input: string): string {
  if (!input) return input;
  let text = input.trim();
  if (!text) return text;

  // Convert spoken punctuation using word boundaries, without rephrasing.
  text = text.replace(/\b(full stop|period)\b/gi, ".");
  text = text.replace(/\bcomma\b/gi, ",");
  text = text.replace(/\bquestion mark\b/gi, "?");
  text = text.replace(/\bexclamation (mark|point)\b/gi, "!");
  text = text.replace(/\bcolon\b/gi, ":");
  text = text.replace(/\bsemicolon\b/gi, ";");

  // Convert spoken layout commands.
  text = text.replace(/\bnew paragraph\b/gi, "\n\n");
  text = text.replace(/\b(new line|next line)\b/gi, "\n");

  // Normalise spacing while preserving deliberate line breaks.
  text = text.replace(/[ \t]+/g, " ");
  text = text.replace(/\s+([,.!?;:])/g, "$1");
  text = text.replace(/([,.!?;:])(?=[^\s\n])/g, "$1 ");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.split("\n").map((line) => line.trim()).join("\n").trim();

  // Capitalise sentence starts and the standalone first-person pronoun.
  text = text.replace(/(^|[.!?]\s+|\n+)([a-z])/g, (_match, prefix: string, letter: string) => prefix + letter.toUpperCase());
  text = text.replace(/\bi\b/g, "I");
  text = text.replace(/\bi'(m|ve|ll|d|re)\b/gi, (_match, suffix: string) => "I'" + suffix.toLowerCase());

  // A paragraph break ends the preceding sentence; a single line break does not.
  text = text.replace(/([A-Za-z0-9])\n\n/g, "$1.\n\n");
  if (/[A-Za-z0-9]$/.test(text)) text += ".";
  return text;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function applyExplicitCorrections(
  text: string,
  corrections: readonly FSIECorrection[],
): { text: string; appliedCorrections: FSIEAppliedCorrection[] } {
  const valid = corrections
    .filter((item) => item.heard.trim() && item.replacement.trim())
    .slice()
    .sort((a, b) => b.heard.length - a.heard.length);

  if (!text || valid.length === 0) return { text, appliedCorrections: [] };

  const applied = new Map<string, FSIEAppliedCorrection>();
  const alternatives = valid.map((item) => escapeRegex(item.heard)).join("|");
  const matcher = new RegExp(`(?<![\\w'’])(${alternatives})(?![\\w'’])`, "gi");
  const corrected = text.replace(matcher, (match) => {
    const rule = valid.find((item) => item.heard.toLowerCase() === match.toLowerCase());
    if (!rule) return match;
    const key = rule.heard.toLowerCase();
    if (!applied.has(key)) applied.set(key, { heard: rule.heard, replacement: rule.replacement });
    return rule.replacement;
  });

  return { text: corrected, appliedCorrections: [...applied.values()] };
}

/**
 * Process recognised text using deterministic rules and only explicitly
 * provided correction mappings. Unrecognised or uncertain words are preserved.
 */
export function processSpeechText(input: string, options: FSIEOptions = {}): FSIEResult {
  const formatted = options.format === false ? input : formatText(input);
  const corrected = applyExplicitCorrections(formatted, options.corrections ?? []);
  return { text: corrected.text, appliedCorrections: corrected.appliedCorrections };
}
