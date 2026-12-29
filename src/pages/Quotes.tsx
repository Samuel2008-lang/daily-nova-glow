import { useState, useEffect, useRef } from "react";
import { Sparkles, Wifi, WifiOff, Share2, ChevronLeft, ChevronRight, Heart, History, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { RewardedAdButton } from "@/components/RewardedAdButton";
import { BannerAd } from "@/components/BannerAd";
import { useQuoteShareImage } from "@/components/QuoteShareImage";
import {
  QUOTE_CACHE_REFRESHED_AT_KEY,
  QUOTES_DATE_KEY,
  QUOTE_INDEX_KEY,
  QUOTE_CACHE_REFILL_THRESHOLD,
  QUOTE_CACHE_TARGET,
  ensureDailyQuoteForToday,
  getMsUntilLocalMidnight,
  mergeQuoteCache,
  readQuoteCache,
  readQuoteHistory,
  readFavoriteQuotes,
  toggleFavoriteQuote,
  takeCachedQuote,
  writeQuoteCache,
  saveQuoteState,
  type Quote,
} from "@/lib/quote-state";

const DAILY_QUOTE_LIMIT = 1;
const REWARDED_QUOTE_COUNT = 1;
const SESSION_CAP = DAILY_QUOTE_LIMIT + (4 * REWARDED_QUOTE_COUNT);
const CACHE_REFRESH_INTERVAL_MS = 6 * 60 * 60 * 1000;
const CACHE_REQUEST_COOLDOWN_MS = 30 * 1000;

const Quotes = () => {
  const [allQuotes, setAllQuotes] = useState<Quote[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showNavigation, setShowNavigation] = useState(false);
  const [history, setHistory] = useState<Quote[]>([]);
  const [favorites, setFavorites] = useState<Quote[]>([]);
  const [activeLibraryPanel, setActiveLibraryPanel] = useState<"history" | "favorites" | null>(null);
  const rewardInProgress = useRef(false);
  const cacheRefillInProgress = useRef(false);
  const refillQuoteCacheRef = useRef<(() => Promise<void>) | null>(null);
  const { toast } = useToast();
  const { shareAsImage } = useQuoteShareImage();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    loadQuotes();
  }, []);

  useEffect(() => {
    void refillQuoteCacheRef.current?.();
  }, [isOnline]);

  const loadQuotes = () => {
    try {
      const loadedQuotes = ensureDailyQuoteForToday();
      const savedIndex = Number.parseInt(localStorage.getItem(QUOTE_INDEX_KEY) || "0", 10);
      const loadedIndex = Math.min(Math.max(savedIndex || 0, 0), loadedQuotes.length - 1);
      setAllQuotes(loadedQuotes);
      setCurrentIndex(loadedIndex);
      saveQuoteState(loadedQuotes, loadedIndex);
      setHistory(readQuoteHistory());
      setFavorites(readFavoriteQuotes());
    } catch (error) {
      console.error("Error loading quotes:", error);
      const fallback = ensureDailyQuoteForToday();
      setAllQuotes(fallback);
      setCurrentIndex(0);
    }
  };

  const refillQuoteCache = async () => {
    const cached = readQuoteCache();
    if (!isOnline) {
      if (cached.length < QUOTE_CACHE_TARGET) writeQuoteCache(mergeQuoteCache(fallbackQuotes, cached));
      return;
    }
    const lastRefresh = Number(localStorage.getItem(QUOTE_CACHE_REFRESHED_AT_KEY) || 0);
    const cacheNeedsRefill = cached.length < QUOTE_CACHE_REFILL_THRESHOLD;
    const cacheIsStale = !lastRefresh || Date.now() - lastRefresh >= CACHE_REFRESH_INTERVAL_MS;
    if (!cacheNeedsRefill && !cacheIsStale) return;
    if (lastRefresh && Date.now() - lastRefresh < CACHE_REQUEST_COOLDOWN_MS && cached.length > 0) return;
    if (cacheRefillInProgress.current) return;
    cacheRefillInProgress.current = true;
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
      localStorage.setItem(QUOTE_CACHE_REFRESHED_AT_KEY, String(Date.now()));
    } catch (error) {
      console.warn("Quote cache refill failed; keeping offline quotes available.", error);
      writeQuoteCache(mergeQuoteCache(fallbackQuotes, cached));
      localStorage.setItem(QUOTE_CACHE_REFRESHED_AT_KEY, String(Date.now()));
    } finally {
      cacheRefillInProgress.current = false;
    }
  };
  refillQuoteCacheRef.current = refillQuoteCache;

  useEffect(() => {
    let midnightTimer = 0;
    let disposed = false;
    const scheduleMidnightRefresh = () => {
      midnightTimer = window.setTimeout(() => {
        if (disposed) return;
        loadQuotes();
        void refillQuoteCacheRef.current?.();
        scheduleMidnightRefresh();
      }, getMsUntilLocalMidnight());
    };
    const refreshIfDateChanged = () => {
      if (localStorage.getItem(QUOTES_DATE_KEY) !== new Date().toDateString()) loadQuotes();
    };
    scheduleMidnightRefresh();
    window.addEventListener("focus", refreshIfDateChanged);
    document.addEventListener("visibilitychange", refreshIfDateChanged);
    return () => {
      disposed = true;
      window.clearTimeout(midnightTimer);
      window.removeEventListener("focus", refreshIfDateChanged);
      document.removeEventListener("visibilitychange", refreshIfDateChanged);
    };
  }, []);


  const handleBonusQuoteReward = async () => {
    if (rewardInProgress.current) return;
    rewardInProgress.current = true;
    try {
    if (allQuotes.length >= SESSION_CAP) {
      toast({ title: "Daily limit reached", description: `You've unlocked all ${SESSION_CAP} quotes for today. Come back tomorrow!` });
      return;
    }
    setShowNavigation(true);
    const remaining = SESSION_CAP - allQuotes.length;
    const want = Math.min(REWARDED_QUOTE_COUNT, remaining);
    // A rewarded ad is one point, so this path appends exactly one quote.
    // Network fetching gets one fast attempt; the local quote guarantees the reward offline.
    const success = await fetchNewQuotes(want, false, 0);
    if (!success) {
      const bonus = getOfflineBonusQuote(allQuotes);
      const final = enforceStorageLimit(appendSingleBonusQuote(allQuotes, bonus));
      const nextIndex = final.length - 1;
      setAllQuotes(final);
      setCurrentIndex(nextIndex);
      saveQuoteState(final, nextIndex);
      toast({ title: "Quote unlocked", description: "A bonus quote is ready." });
    }
    } finally {
      rewardInProgress.current = false;
    }
  };

  const handleAdUnavailable = () => {
    toast({ title: "No bonus quote added", description: "Finish a rewarded ad to unlock one quote." });
  };

  const seeMoreQuotes = () => setShowNavigation(true);

  const nextQuote = async () => {
    const nextIdx = currentIndex + 1;
    if (nextIdx >= allQuotes.length) {
      if (allQuotes.length >= SESSION_CAP) {
        toast({ title: "Daily limit reached", description: `Come back tomorrow for fresh quotes.` });
      } else {
        toast({ title: "Watch an ad to unlock more quotes", description: `You have ${allQuotes.length}/${SESSION_CAP} today.` });
      }
    } else {
      setCurrentIndex(nextIdx);
      saveQuoteState(allQuotes, nextIdx);
    }
  };

  const prevQuote = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      setCurrentIndex(newIndex);
      saveQuoteState(allQuotes, newIndex);
    }
  };

  const handleShare = async () => {
    const currentQuote = allQuotes[currentIndex] || allQuotes[0];
    await shareAsImage(currentQuote.text, currentQuote.author, currentQuote.category || "Inspiration");
  };

  const currentQuote = allQuotes[currentIndex] || allQuotes[0];

  return (
    <div className="container mx-auto px-4 py-8 md:pt-24 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto animate-fade-in">
        <div className="text-center mb-12">
          <div className="inline-block mb-4">
            <Sparkles className="w-16 h-16 text-accent animate-pulse-glow" />
          </div>
          <h1 className="text-4xl font-bold text-accent">Quote of the Day</h1>
          <div className="flex items-center justify-center gap-2 mt-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-success" />
            ) : (
              <WifiOff className="w-4 h-4 text-muted-foreground" />
            )}
            <span className="text-xs text-muted-foreground">{isOnline ? "Online" : "Offline"}</span>
          </div>
        </div>

        <Card className="glass glow-pink p-12 text-center mb-8 min-h-[300px] flex flex-col justify-center">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-accent" />
              <span className="text-muted-foreground">Loading new quotes...</span>
            </div>
          ) : (
            <>
              <p className="text-2xl md:text-3xl italic text-foreground mb-6 leading-relaxed">
                "{currentQuote.text}"
              </p>
              <p className="text-lg text-accent font-medium">— {currentQuote.author}</p>
            </>
          )}
        </Card>

        <div className="flex justify-center gap-4 flex-wrap">
          <Button onClick={handleShare} size="lg" variant="outline" disabled={isLoading}>
            <Share2 className="w-5 h-5 mr-2" />
            Share Quote
          </Button>
          
          {!showNavigation ? (
            <Button onClick={seeMoreQuotes} size="lg" className="glow-pink" disabled={isLoading}>
              <Sparkles className="w-5 h-5 mr-2" />
              See More Quotes
            </Button>
          ) : (
            <>
              <Button onClick={prevQuote} size="lg" variant="outline" disabled={currentIndex === 0 || isLoading}>
                <ChevronLeft className="w-5 h-5 mr-1" />
                Previous
              </Button>
              <Button onClick={nextQuote} size="lg" className="glow-pink group" disabled={isLoading}>
                Next
                <ChevronRight className="w-5 h-5 ml-1" />
              </Button>
            </>
          )}
        </div>

        {isOnline ? (
          <div className="flex justify-center mt-4">
            <RewardedAdButton
              onReward={handleBonusQuoteReward}
              onUnavailable={handleAdUnavailable}
              disabled={allQuotes.length >= SESSION_CAP}
              label={
                allQuotes.length >= SESSION_CAP
                  ? `Daily limit reached (${SESSION_CAP}/${SESSION_CAP})`
                  : `Watch Ad for More Quotes (${allQuotes.length}/${SESSION_CAP})`
              }
            />
          </div>
        ) : (
          <div className="flex justify-center mt-4">
            <p className="text-xs text-muted-foreground italic">No internet connection. Turn on mobile data to watch ads for more quotes.</p>
          </div>
        )}

        {showNavigation && (
          <div className="text-center mt-8">
            <p className="text-sm text-muted-foreground">
              Quote {currentIndex + 1} of {allQuotes.length}
            </p>
          </div>
        )}
      </div>
      <BannerAd position="bottom" />
    </div>
  );
};

export default Quotes;
