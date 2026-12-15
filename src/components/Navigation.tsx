import { useEffect, useState } from "react";
import { Home, FileText, CheckSquare, Target, Clock, MoreHorizontal, Activity, BookOpen, BookMarked, Sparkles, Settings, X, Tags, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import { NavLink } from "./NavLink";

const Navigation = () => {
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  // Always close the More overlay when the route changes — covers tapping any
  // primary nav item, the QuickCapture, or anywhere outside that triggers nav.
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  // Consolidated 4-item nav for thumb-reachability.
  // Notes & Habits live as interactive cards on the Dashboard.
  const primaryItems = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/tasks", icon: CheckSquare, label: "Tasks" },
    { to: "/timeline", icon: Clock, label: "Timeline" },
  ];

  const moreItems = [
    { to: "/notes", icon: FileText, label: "Notes" },
    { to: "/habits", icon: Target, label: "Habits" },
    { to: "/diary", icon: BookOpen, label: "Diary" },
    { to: "/journal", icon: BookMarked, label: "Journal" },
    { to: "/quotes", icon: Sparkles, label: "Quotes" },
    { to: "/tags", icon: Tags, label: "Tags" },
    { to: "/search", icon: Search, label: "Search" },
    { to: "/settings", icon: Settings, label: "Settings" },
    ...(import.meta.env.MODE === "development"
      ? [{ to: "/__developer/diagnostics", icon: Activity, label: "NDD" }]
      : []),
  ];

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 border-t border-border z-50 md:top-0 md:bottom-auto bg-card/95 backdrop-blur-xl"
        style={{ boxShadow: "0 -4px 20px hsl(var(--background) / 0.6)" }}
      >
        <div className="container mx-auto px-2 md:px-4">
          <div className="flex items-center justify-around md:justify-center md:gap-4 py-2 md:py-3">
            {primaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className="flex flex-col md:flex-row items-center gap-0.5 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-lg transition-all duration-300 text-muted-foreground hover:text-primary flex-shrink-0"
                  activeClassName="text-primary glow"
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] md:text-sm font-medium">{item.label}</span>
                </NavLink>
              );
            })}
            {/* More button */}
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="daily-nova-more-menu"
              aria-label={moreOpen ? "Close more navigation menu" : "Open more navigation menu"}
              onClick={() => setMoreOpen(!moreOpen)}
              className={`flex flex-col md:flex-row items-center gap-0.5 md:gap-2 px-2 md:px-3 py-1.5 md:py-2 rounded-lg transition-all duration-300 flex-shrink-0 ${
                moreOpen ? "text-primary" : "text-muted-foreground hover:text-primary"
              }`}
            >
              {moreOpen ? <X className="w-5 h-5" /> : <MoreHorizontal className="w-5 h-5" />}
              <span className="text-[10px] md:text-sm font-medium">More</span>
            </button>
          </div>
        </div>
      </nav>

      {/* More menu overlay */}
      {moreOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm" onClick={() => setMoreOpen(false)} />
          <div className="fixed bottom-16 md:top-16 md:bottom-auto left-0 right-0 z-50 flex justify-center px-4 animate-fade-in">
            <div id="daily-nova-more-menu" className="glass border border-border/50 rounded-2xl p-3 w-full max-w-sm grid grid-cols-3 gap-2 max-h-[80vh] overflow-y-auto"
              style={{ boxShadow: "0 0 30px hsl(var(--primary) / 0.1)" }}
            >
              {moreItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className="flex flex-col items-center gap-1 py-3 px-1 rounded-xl transition-all duration-200 text-muted-foreground hover:text-primary hover:bg-muted/50"
                    activeClassName="text-primary bg-muted/50"
                    onClick={() => setMoreOpen(false)}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] font-medium">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Navigation;
