import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Load a batch for the local cache instead of requesting only three random quotes.
    // The free endpoint returns a batch of up to 50 and is rate-limited, so the
    // app calls this function only when its local cache reaches the refill threshold.
    try {
      const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
      const requestedCount = Math.max(1, Math.min(50, Number(body?.count) || 20));
      const resp = await fetch("https://zenquotes.io/api/quotes", {
        headers: { "User-Agent": "DailyNova/1.0" },
        signal: AbortSignal.timeout(8_000),
      });
      if (resp.ok) {
        const data: unknown = await resp.json();
        if (Array.isArray(data)) {
          const quotes = data
            .filter((item): item is { q: string; a?: string } => typeof item?.q === "string" && item.q.trim().length > 0)
            .slice(0, requestedCount)
            .map((item) => ({ text: item.q.trim(), author: item.a || "Unknown" }));
          if (quotes.length > 0) {
            return new Response(JSON.stringify({ quotes }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
        }
      }
    } catch (e) {
      console.error("ZenQuotes batch request failed:", e);
    }

    // Final fallback: hardcoded quotes
    const fallbackQuotes = [
      { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
      { text: "Your time is limited, so don't waste it living someone else's life.", author: "Steve Jobs" },
      { text: "In the middle of difficulty lies opportunity.", author: "Albert Einstein" },
    ];
    return new Response(
      JSON.stringify({ quotes: fallbackQuotes }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("fetch-quotes error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
