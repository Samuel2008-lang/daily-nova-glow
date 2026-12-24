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

const SENTENCE_STARTERS = new Set([
  "i", "we", "you", "he", "she", "it", "they", "this", "that", "these", "those",
  "how", "what", "when", "where", "why", "who", "which", "can", "could", "would",
  "should", "do", "does", "did", "is", "are", "was", "were", "then", "next",
  "but", "and", "so", "however", "please", "tomorrow", "today",
]);

const NON_COMMAND_PREDECESSORS = new Set([
  "a", "an", "the", "this", "that", "each", "every", "one", "another",
  "long", "short", "whole", "certain", "specific", "historical", "same",
  "in", "during", "for", "of", "after", "before", "over", "per",
  "my", "your", "his", "her", "our", "their", "its", "large", "small",
  "irritable", "sigmoid", "transverse",
]);

const NON_COMMAND_FOLLOWERS = new Set([
  "of", "is", "was", "were", "means", "meaning", "symbol", "sign", "word",
  "mark", "character", "separated", "separates", "cancer", "disease",
  "screening", "oscopy", "drama", "point", "period",
]);

type PunctuationKind = "sentence" | "comma" | "separator";

function shouldConvertPunctuation(
  source: string,
  offset: number,
  phraseLength: number,
  kind: PunctuationKind,
): boolean {
  const before = source.slice(0, offset).trimEnd();
  const after = source.slice(offset + phraseLength).trimStart();
  const previousWord = before.match(/[a-z]+(?:['’][a-z]+)?$/i)?.[0]?.toLowerCase();
  const nextWord = after.match(/^[a-z]+(?:['’][a-z]+)?/i)?.[0]?.toLowerCase();

  if (!previousWord || NON_COMMAND_PREDECESSORS.has(previousWord)) return false;
  if (nextWord && NON_COMMAND_FOLLOWERS.has(nextWord)) return false;

  if (kind === "comma") {
    // A spoken comma normally separates two phrases. Do not turn a lone
    // mention such as "the comma" or "comma separated values" into punctuation.
    return !after || !!nextWord;
  }

  if (kind === "separator") {
    // Colon and semicolon commands should have content on both sides, unless
    // they clearly close the dictated sentence.
    return !after || !!nextWord;
  }

  // "Period", "question mark", and "exclamation mark" are commands only at
  // a clear sentence boundary. Ordinary noun phrases are preserved.
  return !after || (!!nextWord && SENTENCE_STARTERS.has(nextWord));
}

function replaceSpokenPunctuation(
  input: string,
  pattern: RegExp,
  punctuation: string,
  kind: PunctuationKind,
): string {
  return input.replace(pattern, (match, offset: number, source: string) =>
    shouldConvertPunctuation(source, offset, match.length, kind) ? punctuation : match
  );
}

/** Format dictated text without paraphrasing or inventing content. */
export function formatSpeechText(input: string): string {
  if (!input) return input;
  let text = input.trim();
  if (!text) return text;

  text = replaceSpokenPunctuation(text, /\b(?:full stop|period)\b/gi, ".", "sentence");
  text = replaceSpokenPunctuation(text, /\bcomma\b/gi, ",", "comma");
  text = replaceSpokenPunctuation(text, /\bquestion mark\b/gi, "?", "sentence");
  text = replaceSpokenPunctuation(text, /\bexclamation (?:mark|point)\b/gi, "!", "sentence");
  text = replaceSpokenPunctuation(text, /\bcolon\b/gi, ":", "separator");
  text = replaceSpokenPunctuation(text, /\bsemicolon\b/gi, ";", "separator");

  // Add greeting + vocative comma and sentence boundary when followed by a clause.
  text = text.replace(
    /\b(good (?:morning|afternoon|evening)|hello|hi)\s+(everyone|everybody|guys|friends|team|all)\b(?=\s+[a-z])/gi,
    (_m, greeting: string, vocative: string) => `${greeting}, ${vocative}.`,
  );

  // Convert explicit layout commands, not ordinary mentions of a new line.
  text = text.replace(/\bnew paragraph\b/gi, "\n\n");
  text = text.replace(/\b(new line|next line)\b/gi, "\n");

  text = text.replace(/[ \t]+/g, " ");
  text = text.replace(/\s+([,.!?;:])/g, "$1");
  text = text.replace(/([,.!?;:])(?=[^\s\n])/g, "$1 ");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text
    .split("\n")
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return "";
      if (/[.!?;:]$/.test(trimmed)) return trimmed;
      const lastSegment = trimmed.split(/[.!?]\s+/).pop()?.trim() ?? trimmed;
      const isQuestion =
        /^(?:are|is|was|were|do|does|did|can|could|would|should|will|have|has|had|how|what|when|where|why|who|whom|whose|which)\b/i.test(lastSegment) ||
        /,\s*(?:how|what|when|where|why|who|which|are|is|do|does|did|can|could|would|should|will)\b/i.test(lastSegment);
      return trimmed + (isQuestion ? "?" : ".");
    })
    .join("\n")
    .trim();

  text = text.replace(/(^|[.!?]\s+|\n+)([a-z])/g, (_match, prefix: string, letter: string) => prefix + letter.toUpperCase());
  text = text.replace(/\bi\b/g, "I");
  text = text.replace(/\bi'(m|ve|ll|d|re)\b/gi, (_match, suffix: string) => "I'" + suffix.toLowerCase());

  // Capitalise common proper nouns (days of the week, months, languages/nationalities).
  // Handle "may" contextually so the modal verb ("may have") stays lowercase.
  text = text.replace(
    /\\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|june|july|august|september|october|november|december|english|nigeria|nigerian)\\b/gi,
    (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
  );
  text = text.replace(
    /\\b(in|on|of|by|until|till|since|from|before|after|during)\\s+may\\b|\\bmay\\s+(\\d{1,2})\\b/gi,
    (match) => match.replace(/\\bmay\\b/i, "May"),
  );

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
  const formatted = options.format === false ? input : formatSpeechText(input);
  const corrected = applyExplicitCorrections(formatted, options.corrections ?? []);
  return { text: corrected.text, appliedCorrections: corrected.appliedCorrections };
}
