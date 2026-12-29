import {
  QUOTE_CACHE_REFRESHED_AT_KEY,
  QUOTE_CACHE_REFILL_THRESHOLD,
  QUOTE_CACHE_TARGET,
  fallbackQuotes,
  mergeQuoteCache,
  readQuoteCache,
  readQuoteHistory,
  readFavoriteQuotes,
  writeQuoteCache,
  type Quote,
} from "@/lib/quote-state";

const CACHE_REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;
const CACHE_REQUEST_COOLDOWN_MS = 30 * 1000;
const QUOTE_LIBRARY_FETCH_SIZE = 50;
let refillInFlight: Promise<void> | null = null;

const uniqueLibraryQuotes = (quotes: Quote[]): Quote[] => {
  const seen = new Set<string>();
  return quotes.filter((quote) => {
    const text = quote?.text?.trim();
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  }).map((quote) => ({
    text: quote.text.trim(),
    author: quote.author?.trim() || "Unknown",
    category: quote.category?.trim() || "Inspiration",
  }));
};

/**
 * Loads a browse-only quote batch. It never writes the daily quote state,
 * cache, history, favourites, or daily allowance.
 */
export const fetchQuoteLibrary = async (): Promise<Quote[]> => {
  const localLibrary = uniqueLibraryQuotes([
    ...readQuoteCache(),
    ...readQuoteHistory(),
    ...readFavoriteQuotes(),
    ...fallbackQuotes,
  ]);
  if (typeof navigator !== "undefined" && !navigator.onLine) return localLibrary;

  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\\/+$/, "");
    const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!supabaseUrl || !supabaseKey) return localLibrary;

    const response = await fetch(supabaseUrl + "/functions/v1/fetch-quotes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
        Authorization: "Bearer " + supabaseKey,
      },
      body: JSON.stringify({ count: QUOTE_LIBRARY_FETCH_SIZE }),
    });
    if (!response.ok) return localLibrary;

    const data: { quotes?: unknown } = await response.json();
    type QuoteApiItem = { text?: string; q?: string; author?: string; a?: string };
    const incoming: Quote[] = Array.isArray(data?.quotes)
      ? (data.quotes as QuoteApiItem[]).map((item) => ({
          text: item.text || item.q || "",
          author: item.author || item.a || "Unknown",
          category: "Inspiration",
        })).filter((quote) => quote.text.trim().length > 0)
      : [];
    return uniqueLibraryQuotes([...incoming, ...localLibrary]);
  } catch (error) {
    console.warn("Quote library request failed; showing locally available quotes.", error);
    return localLibrary;
  }
};

export const refillQuoteCache = async (): Promise<void> => {
  const cached = readQuoteCache();
  const online = typeof navigator === "undefined" || navigator.onLine;

  if (!online) {
    if (cached.length < QUOTE_CACHE_TARGET) writeQuoteCache(mergeQuoteCache(fallbackQuotes, cached));
    return;
  }

  const lastRefresh = Number(localStorage.getItem(QUOTE_CACHE_REFRESHED_AT_KEY) || 0);
  const needsRefill = cached.length < QUOTE_CACHE_REFILL_THRESHOLD;
  const isStale = !lastRefresh || Date.now() - lastRefresh >= CACHE_REFRESH_INTERVAL_MS;
  if (!needsRefill && !isStale) return;
  if (refillInFlight) return refillInFlight;

  if (lastRefresh && Date.now() - lastRefresh < CACHE_REQUEST_COOLDOWN_MS && cached.length > 0) {
    if (needsRefill && typeof window !== "undefined") {
      const retryIn = Math.max(1_000, CACHE_REQUEST_COOLDOWN_MS - (Date.now() - lastRefresh) + 250);
      window.setTimeout(() => void refillQuoteCache(), retryIn);
    }
    return;
  }

  refillInFlight = (async () => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, "");
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
      if (!supabaseUrl || !supabaseKey) throw new Error("The quote service is not configured.");

      const response = await fetch(supabaseUrl + "/functions/v1/fetch-quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseKey,
          Authorization: "Bearer " + supabaseKey,
        },
        body: JSON.stringify({ count: QUOTE_CACHE_TARGET }),
      });
      if (!response.ok) throw new Error("Quote service request failed (" + response.status + ").");

      const data: { quotes?: unknown } = await response.json();
      type QuoteApiItem = { text?: string; q?: string; author?: string; a?: string; category?: string; type?: string };
      const incoming: Quote[] = Array.isArray(data?.quotes)
        ? (data.quotes as QuoteApiItem[]).map((item) => ({
            text: item.text || item.q || "",
            author: item.author || item.a || "Unknown",
            category: item.category || item.type || "Inspiration",
          })).filter((quote) => quote.text.trim().length > 0)
        : [];

      const merged = mergeQuoteCache(cached, incoming);
      writeQuoteCache(mergeQuoteCache(fallbackQuotes, merged));
    } catch (error) {
      console.warn("Quote cache refill failed; keeping offline quotes available.", error);
      writeQuoteCache(mergeQuoteCache(fallbackQuotes, cached));
    } finally {
      localStorage.setItem(QUOTE_CACHE_REFRESHED_AT_KEY, String(Date.now()));
      refillInFlight = null;
    }
  })();

  return refillInFlight;
};
