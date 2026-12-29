import { useState, useEffect, useRef } from "react";
import { Sparkles, Wifi, WifiOff, Share2, ChevronLeft, ChevronRight, Heart, History, Bookmark, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { RewardedAdButton } from "@/components/RewardedAdButton";
import { BannerAd } from "@/components/BannerAd";
import { useQuoteShareImage } from "@/components/QuoteShareImage";
import { fetchQuoteLibrary, refillQuoteCache } from "@/lib/quote-cache-service";
import {
  QUOTES_DATE_KEY,
  QUOTE_INDEX_KEY,
  ensureDailyQuoteForToday,
  getMsUntilLocalMidnight,
  readQuoteHistory,
  readFavoriteQuotes,
  toggleFavoriteQuote,
  takeCachedQuote,
  saveQuoteState,
  type Quote,
} from "@/lib/quote-state";

const DAILY_QUOTE_LIMIT = 1;
const REWARDED_QUOTE_COUNT = 1;
const SESSION_CAP = DAILY_QUOTE_LIMIT + (4 * REWARDED_QUOTE_COUNT);

const Quotes = () => {
  const [allQuotes, setAllQuotes] = useState<Quote[]>(() => ensureDailyQuoteForToday());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showNavigation, setShowNavigation] = useState(false);
  const [history, setHistory] = useState<Quote[]>([]);
  const [favorites, setFavorites] = useState<Quote[]>([]);
  const [activeLibraryPanel, setActiveLibraryPanel] = useState<"history" | "favorites" | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryQuotes, setLibraryQuotes] = useState<Quote[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [librarySearch, setLibrarySearch] = useState("");
  const rewardInProgress = useRef(false);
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
    void refillQuoteCache();
  }, [isOnline]);

  useEffect(() => {
    if (!libraryOpen || libraryQuotes.length > 0) return;
    let active = true;
    setLibraryLoading(true);
    void fetchQuoteLibrary()
      .then((quotes) => { if (active) setLibraryQuotes(quotes); })
      .finally(() => { if (active) setLibraryLoading(false); });
    return () => { active = false; };
  }, [libraryOpen, libraryQuotes.length]);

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


  useEffect(() => {
    let midnightTimer = 0;
    let disposed = false;
    const scheduleMidnightRefresh = () => {
      midnightTimer = window.setTimeout(() => {
        if (disposed) return;
        loadQuotes();
        void refillQuoteCache();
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
        toast({ title: "Daily limit reached", description: "You've unlocked all " + SESSION_CAP + " quotes for today. Come back tomorrow!" });
        return;
      }
      setShowNavigation(true);
      const bonus = takeCachedQuote(new Set(allQuotes.map((quote) => quote.text)));
      const final = [...allQuotes, bonus].slice(0, SESSION_CAP);
      const nextIndex = final.length - 1;
      setAllQuotes(final);
      setCurrentIndex(nextIndex);
      saveQuoteState(final, nextIndex);
      setHistory(readQuoteHistory());
      toast({ title: "Quote unlocked", description: "Your bonus quote is ready." });
      void refillQuoteCache();
    } finally {
      rewardInProgress.current = false;
    }
  };

  const handleAdUnavailable = () => {
    toast({ title: "No bonus quote added", description: "Finish a rewarded ad to unlock one quote." });
  };

  const seeMoreQuotes = () => setShowNavigation(true);

  const nextQuote = () => {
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
    await shareAsImage(currentQuote.text, currentQuote.author);
  };

  const currentQuote = allQuotes[currentIndex] || allQuotes[0];
  const filteredLibraryQuotes = libraryQuotes.filter((quote) =>
    !librarySearch.trim()
      || quote.text.toLowerCase().includes(librarySearch.trim().toLowerCase())
      || quote.author.toLowerCase().includes(librarySearch.trim().toLowerCase())
  );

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
          <>
            <p className="text-2xl md:text-3xl italic text-foreground mb-6 leading-relaxed">"{currentQuote.text}"</p>
            <p className="text-lg text-accent font-medium">— {currentQuote.author}</p>
          </>
        </Card>

        <div className="flex justify-center gap-4 flex-wrap">
          <Button onClick={handleShare} size="lg" variant="outline">
            <Share2 className="w-5 h-5 mr-2" />
            Share Quote
          </Button>
          <Button onClick={() => {
            const result = toggleFavoriteQuote(currentQuote);
            setFavorites(result.favorites);
            if (result.limitReached) toast({ title: "Favourites limit reached", description: "You can save up to 30 favourite quotes." });
            else toast({ title: result.added ? "Added to favourites" : "Removed from favourites" });
          }} size="lg" variant="outline">
            <Heart className={"mr-2 h-5 w-5 " + (favorites.some((quote) => quote.text === currentQuote.text) ? "fill-current text-pink-500" : "")} />
            {favorites.some((quote) => quote.text === currentQuote.text) ? "Saved" : "Favourite"}
          </Button>
          
          {!showNavigation ? (
            <Button onClick={seeMoreQuotes} size="lg" className="glow-pink" >
              <Sparkles className="w-5 h-5 mr-2" />
              See More Quotes
            </Button>
          ) : (
            <>
              <Button onClick={prevQuote} size="lg" variant="outline" disabled={currentIndex === 0}>
                <ChevronLeft className="w-5 h-5 mr-1" />
                Previous
              </Button>
              <Button onClick={nextQuote} size="lg" className="glow-pink group" >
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
        <div className="mt-8 flex justify-center gap-2 flex-wrap">
          <Button variant={activeLibraryPanel === "history" ? "secondary" : "outline"} onClick={() => setActiveLibraryPanel(activeLibraryPanel === "history" ? null : "history")}>
            <History className="mr-2 h-4 w-4" />History ({history.length})
          </Button>
          <Button variant={activeLibraryPanel === "favorites" ? "secondary" : "outline"} onClick={() => setActiveLibraryPanel(activeLibraryPanel === "favorites" ? null : "favorites")}>
            <Bookmark className="mr-2 h-4 w-4" />Favourites ({favorites.length}/30)
          </Button>
          <Button variant={libraryOpen ? "secondary" : "outline"} aria-expanded={libraryOpen} onClick={() => setLibraryOpen((open) => !open)}>
            <Search className="mr-2 h-4 w-4" />Quote Library
          </Button>
        </div>
        {activeLibraryPanel && (
          <Card className="mt-4 glass p-4">
            <h2 className="mb-3 font-semibold">{activeLibraryPanel === "history" ? "Recent quote history" : "Favourite quotes"}</h2>
            {(activeLibraryPanel === "history" ? history : favorites).length === 0 ? (
              <p className="text-sm text-muted-foreground">No quotes here yet.</p>
            ) : (
              <div className="max-h-80 space-y-3 overflow-y-auto">
                {(activeLibraryPanel === "history" ? history : favorites).map((quote, index) => (
                  <div key={quote.text + index} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed">“{quote.text}”</p>
                      <p className="mt-1 text-xs text-muted-foreground">— {quote.author}</p>
                    </div>
                    {activeLibraryPanel === "favorites" && (
                      <Button size="icon" variant="ghost" aria-label="Remove favourite" onClick={() => setFavorites(toggleFavoriteQuote(quote).favorites)}>
                        <Heart className="h-4 w-4 fill-current text-pink-500" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {libraryOpen && (
          <Card className="mt-4 glass p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Explore quote library</h2>
                <p className="text-xs text-muted-foreground">Browse and search without using your daily quote allowance.</p>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{libraryQuotes.length} quotes</span>
            </div>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={librarySearch} onChange={(event) => setLibrarySearch(event.target.value)} placeholder="Search quotes or authors…" aria-label="Search quote library" className="pl-9" />
            </div>
            {libraryLoading ? (
              <p role="status" className="py-6 text-center text-sm text-muted-foreground">Loading quotes…</p>
            ) : filteredLibraryQuotes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No matching quotes found.</p>
            ) : (
              <div className="max-h-[28rem] space-y-3 overflow-y-auto">
                {filteredLibraryQuotes.map((quote, index) => {
                  const saved = favorites.some((item) => item.text === quote.text);
                  return (
                    <div key={quote.text + index} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-relaxed">“{quote.text}”</p>
                        <p className="mt-1 text-xs text-muted-foreground">— {quote.author}</p>
                      </div>
                      <Button size="icon" variant="ghost" aria-label={saved ? "Remove from favourites" : "Add to favourites"} onClick={() => {
                        const result = toggleFavoriteQuote(quote);
                        setFavorites(result.favorites);
                        if (result.limitReached) toast({ title: "Favourites limit reached", description: "You can save up to 30 favourite quotes." });
                      }}>
                        <Heart className={"h-4 w-4 " + (saved ? "fill-current text-pink-500" : "")} />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

      </div>
      <p className="mt-5 text-center text-xs text-muted-foreground">Inspirational quotes provided by <a href="https://zenquotes.io/" target="_blank" rel="noreferrer" className="underline underline-offset-2">ZenQuotes</a>.</p>
      <BannerAd position="bottom" />
    </div>
  );
};

export default Quotes;
