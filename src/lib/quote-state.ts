export interface Quote {
  text: string;
  author: string;
  category: string;
}

export const ALL_QUOTES_KEY = "daily-quotes-all";
export const QUOTES_DATE_KEY = "daily-quotes-date";
export const QUOTE_INDEX_KEY = "daily-quote-index";
export const QUOTE_DAILY_FETCHED_KEY = "daily-quotes-fetched-date";
export const QUOTE_CACHE_KEY = "daily-nova-quote-cache-v1";
export const QUOTE_CACHE_REFRESHED_AT_KEY = "daily-nova-quote-cache-refreshed-at";
export const QUOTE_HISTORY_KEY = "daily-nova-quote-history-v1";
export const QUOTE_FAVORITES_KEY = "daily-nova-quote-favorites-v1";
export const QUOTE_CACHE_TARGET = 20;
export const QUOTE_CACHE_REFILL_THRESHOLD = 10;
export const QUOTE_HISTORY_LIMIT = 100;
export const QUOTE_FAVORITES_LIMIT = 30;
export const QUOTE_STATE_EVENT = "dailynova:quote-state-changed";

export const fallbackQuotes: Quote[] = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs", category: "Purpose" },
  { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt", category: "Courage" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius", category: "Perseverance" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier", category: "Success" },
  { text: "Act as if what you do makes a difference. It does.", author: "William James", category: "Purpose" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi", category: "Action" },
  { text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe", category: "Action" },
  { text: "Great things are done by a series of small things brought together.", author: "Vincent van Gogh", category: "Perseverance" },
  { text: "It always seems impossible until it's done.", author: "Nelson Mandela", category: "Courage" },
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain", category: "Action" },
  { text: "Difficult roads often lead to beautiful destinations.", author: "Zig Ziglar", category: "Resilience" },
  { text: "What you do every day matters more than what you do once in a while.", author: "Gretchen Rubin", category: "Habits" },
  { text: "Keep your face always toward the sunshine, and shadows will fall behind you.", author: "Walt Whitman", category: "Hope" },
  { text: "Small steps still move you forward.", author: "Daily Nova", category: "Progress" },
  { text: "Consistency turns intention into progress.", author: "Daily Nova", category: "Discipline" },
  { text: "Let today's effort become tomorrow's strength.", author: "Daily Nova", category: "Growth" },
  { text: "Your next chapter can begin with one brave decision.", author: "Daily Nova", category: "Courage" },
  { text: "Growth often begins where comfort ends.", author: "Daily Nova", category: "Growth" },
  { text: "Be patient with the process, and faithful to the effort.", author: "Daily Nova", category: "Perseverance" },
  { text: "Choose the next right step, then take it.", author: "Daily Nova", category: "Action" },
];

export function getTodayKey(date = new Date()): string {
  return date.toDateString();
}

export function getDailyFallbackQuote(date = new Date()): Quote {
  const localDayNumber = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const index = ((localDayNumber % fallbackQuotes.length) + fallbackQuotes.length) % fallbackQuotes.length;
  return fallbackQuotes[index];
}

const uniqueQuotes = (quotes: Quote[]): Quote[] => {
  const seen = new Set<string>();
  return quotes.filter((quote) => {
    const text = typeof quote?.text === "string" ? quote.text.trim() : "";
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  }).map((quote) => ({
    text: quote.text.trim(),
    author: quote.author?.trim() || "Unknown",
    category: quote.category?.trim() || "Inspiration",
  }));
};

export function mergeQuoteCache(current: Quote[], incoming: Quote[], limit = QUOTE_CACHE_TARGET): Quote[] {
  const history = new Set(readQuoteHistory().map((quote) => quote.text));
  return uniqueQuotes([...incoming, ...current]).filter((quote) => !history.has(quote.text)).slice(0, limit);
}

export function readQuoteCache(): Quote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUOTE_CACHE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? uniqueQuotes(parsed as Quote[]).slice(0, QUOTE_CACHE_TARGET) : [];
  } catch {
    return [];
  }
}

export function writeQuoteCache(quotes: Quote[]): Quote[] {
  const next = uniqueQuotes(quotes).slice(0, QUOTE_CACHE_TARGET);
  if (typeof window !== "undefined") window.localStorage.setItem(QUOTE_CACHE_KEY, JSON.stringify(next));
  return next;
}

export function readQuoteHistory(): Quote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUOTE_HISTORY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? uniqueQuotes(parsed).slice(0, QUOTE_HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
}

export function recordQuoteHistory(quote: Quote): Quote[] {
  const history = [quote, ...readQuoteHistory().filter((item) => item.text !== quote.text)].slice(0, QUOTE_HISTORY_LIMIT);
  if (typeof window !== "undefined") window.localStorage.setItem(QUOTE_HISTORY_KEY, JSON.stringify(history));
  return history;
}

export function readFavoriteQuotes(): Quote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUOTE_FAVORITES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? uniqueQuotes(parsed).slice(0, QUOTE_FAVORITES_LIMIT) : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteQuote(quote: Quote): { favorites: Quote[]; added: boolean; limitReached: boolean } {
  const favorites = readFavoriteQuotes();
  const existing = favorites.some((item) => item.text === quote.text);
  if (existing) {
    const next = favorites.filter((item) => item.text !== quote.text);
    if (typeof window !== "undefined") window.localStorage.setItem(QUOTE_FAVORITES_KEY, JSON.stringify(next));
    return { favorites: next, added: false, limitReached: false };
  }
  if (favorites.length >= QUOTE_FAVORITES_LIMIT) return { favorites, added: false, limitReached: true };
  const next = [quote, ...favorites];
  if (typeof window !== "undefined") window.localStorage.setItem(QUOTE_FAVORITES_KEY, JSON.stringify(next));
  return { favorites: next, added: true, limitReached: false };
}

export function takeCachedQuote(excludedTexts: ReadonlySet<string> = new Set()): Quote {
  const cache = readQuoteCache();
  const historyTexts = new Set(readQuoteHistory().map((quote) => quote.text));
  const index = cache.findIndex((quote) => !excludedTexts.has(quote.text) && !historyTexts.has(quote.text));
  if (index >= 0) {
    const [quote] = cache.splice(index, 1);
    writeQuoteCache(cache);
    recordQuoteHistory(quote);
    return quote;
  }
  const fallback = fallbackQuotes.find((quote) => !excludedTexts.has(quote.text) && !historyTexts.has(quote.text))
    ?? fallbackQuotes.find((quote) => !excludedTexts.has(quote.text))
    ?? getDailyFallbackQuote();
  recordQuoteHistory(fallback);
  return fallback;
}

export function getMsUntilLocalMidnight(now = new Date()): number {
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 50);
  return Math.max(1_000, nextMidnight.getTime() - now.getTime());
}

export function ensureDailyQuoteForToday(): Quote[] {
  if (typeof window === "undefined") return [getDailyFallbackQuote()];
  const today = getTodayKey();
  try {
    if (window.localStorage.getItem(QUOTES_DATE_KEY) === today) {
      const raw = window.localStorage.getItem(ALL_QUOTES_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed) && parsed.length > 0) return uniqueQuotes(parsed as Quote[]).slice(0, 20);
    }
  } catch {
    // Replace malformed or stale daily state with a fresh local quote.
  }
  const daily = takeCachedQuote();
  saveQuoteState([daily], 0);
  return [daily];
}

export function getQuoteAtIndex(quotes: Quote[], index: number): Quote | null {
  if (quotes.length === 0) return null;
  const safeIndex = Math.max(0, Math.min(Number.isFinite(index) ? Math.trunc(index) : 0, quotes.length - 1));
  return quotes[safeIndex] ?? null;
}

export function appendSingleBonusQuote(quotes: Quote[], bonus: Quote): Quote[] {
  return [...quotes, bonus];
}

export function saveQuoteState(quotes: Quote[], index: number): void {
  if (typeof window === "undefined") return;
  const safeIndex = quotes.length === 0 ? 0 : Math.max(0, Math.min(Math.trunc(index), quotes.length - 1));
  window.localStorage.setItem(ALL_QUOTES_KEY, JSON.stringify(quotes));
  window.localStorage.setItem(QUOTES_DATE_KEY, getTodayKey());
  window.localStorage.setItem(QUOTE_INDEX_KEY, String(safeIndex));
  window.dispatchEvent(new Event(QUOTE_STATE_EVENT));
}

export function readActiveQuote(): Quote {
  if (typeof window === "undefined") return getDailyFallbackQuote();
  const quotes = ensureDailyQuoteForToday();
  const index = Number.parseInt(window.localStorage.getItem(QUOTE_INDEX_KEY) || "0", 10);
  return getQuoteAtIndex(quotes, index) ?? getDailyFallbackQuote();
}