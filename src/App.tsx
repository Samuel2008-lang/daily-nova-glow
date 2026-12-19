import { useState, useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
const Notes = lazy(() => import("./pages/Notes"));
const Tasks = lazy(() => import("./pages/Tasks"));
const Habits = lazy(() => import("./pages/Habits"));
const Diary = lazy(() => import("./pages/Diary"));
const Journal = lazy(() => import("./pages/Journal"));
const Quotes = lazy(() => import("./pages/Quotes"));
const Settings = lazy(() => import("./pages/Settings"));
const Timeline = lazy(() => import("./pages/Timeline"));
const Tags = lazy(() => import("./pages/Tags"));
const Search = lazy(() => import("./pages/Search"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const DeveloperDiagnostics = lazy(() => import("./pages/DeveloperDiagnostics"));
import NotFound from "./pages/NotFound";
import Navigation from "./components/Navigation";
import QuickCapture from "./components/QuickCapture";
import DailyReset from "./components/DailyReset";
import { InterstitialAdManager } from "./components/InterstitialAdManager";
import SplashScreen from "./components/SplashScreen";
import WelcomeScreen from "./components/WelcomeScreen";
import LockScreen from "./components/LockScreen";
import PinGate from "./components/PinGate";
import { storage, STORAGE_ISSUE_EVENT, type StorageIssue } from "./lib/storage";
import { useToast } from "./hooks/use-toast";
import { notificationService } from "./lib/notifications";
import { rescheduleAllTaskNotifications } from "./lib/task-reminders";
import { completeReminder, snoozeReminder } from "./lib/reminder-actions";
import type { ReminderActionPayload } from "./lib/reminder-actions";
import { Button } from "./components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import FormatPickerHost from "./components/FormatPicker";
import { AlarmClock, BellRing, Bell, CalendarDays, Clock3 } from "lucide-react";
import { playSound, startVibration, stopVibration } from "./lib/alarm-audio";
import { plainText } from "./lib/rich-text";
import { SNOOZE_OPTIONS } from "./lib/reminder-status";
import { hasStoredPin } from "./lib/pin-security";
import { isNddExclusiveModeActive, NDD_SESSION_CHANGE_EVENT } from "./lib/ndd/session-store";

const queryClient = new QueryClient();

const StorageIssueNotifier = () => {
  const { toast } = useToast();

  useEffect(() => {
    const handleIssue = (event: Event) => {
      const issue = (event as CustomEvent<StorageIssue>).detail;
      const isWrite = issue.kind === "write";
      toast({
        title: isWrite ? "Changes could not be saved" : "Saved data needs attention",
        description: isWrite
          ? "Your device could not save this change. Check available storage and try again. Existing saved data has not been deliberately cleared."
          : "Some saved information could not be read. The original data has been preserved, and this section may be temporarily read-only until the data is restored.",
        variant: "destructive",
      });
    };
    window.addEventListener(STORAGE_ISSUE_EVENT, handleIssue);
    return () => window.removeEventListener(STORAGE_ISSUE_EVENT, handleIssue);
  }, [toast]);

  return null;
};

const NotificationRouter = () => {
  const navigate = useNavigate();
  useEffect(() => {
    let handle: { remove: () => void } | undefined;
    let receiveHandle: { remove: () => void } | undefined;
    (async () => {
      try {
        const { Capacitor } = await import("@capacitor/core");
        if (!Capacitor.isNativePlatform()) return;
        const { LocalNotifications } = await import("@capacitor/local-notifications");
        handle = await LocalNotifications.addListener("localNotificationActionPerformed", async (event) => {
          const extra = event.notification.extra || {};
          const actionId = event.actionId;
          const payload: ReminderActionPayload = {
            taskId: extra.taskId,
            visibleId: Number(extra.visibleId || extra.taskGroupId || event.notification.id),
            title: event.notification.title,
            alertLevel: extra.alertLevel,
            notificationSound: extra.notificationSound,
            snoozeMinutes: Number(extra.snoozeMinutes || 10),
            vibrationEnabled: extra.vibrationEnabled !== false,
          };

          if (actionId === "complete") {
            await completeReminder(payload);
            return;
          }

          if (actionId === "snooze") {
            await snoozeReminder(payload);
            return;
          }

          if (extra.fullScreen && payload.taskId) {
            window.dispatchEvent(new CustomEvent("dailynova:reminder-alert", { detail: payload }));
          }

          const route = extra.route;
          navigate(typeof route === "string" && route.startsWith("/") ? route : "/");
        });
        receiveHandle = await LocalNotifications.addListener("localNotificationReceived", (notification) => {
          const extra = notification.extra || {};
          if (extra.fullScreen && extra.taskId) {
            window.dispatchEvent(new CustomEvent("dailynova:reminder-alert", {
              detail: {
                taskId: extra.taskId,
                visibleId: Number(extra.visibleId || extra.taskGroupId || notification.id),
                title: notification.title,
                alertLevel: extra.alertLevel,
                notificationSound: extra.notificationSound,
                snoozeMinutes: Number(extra.snoozeMinutes || 10),
                vibrationEnabled: extra.vibrationEnabled !== false,
              } satisfies ReminderActionPayload,
            }));
          }
        });
      } catch (error) {
        console.error("Failed to register notification listeners:", error);
      }
    })();
    return () => {
      handle?.remove();
      receiveHandle?.remove();
    };
  }, [navigate]);
  return null;
};

const NddGuidedCheckOverlay = () => {
  const [prompt, setPrompt] = useState<NddGuidedPrompt | null>(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const onRequest = (event: Event) => {
      const next = (event as CustomEvent<NddGuidedPrompt>).detail;
      if (!next?.requestId) return;
      setFeedback("");
      setPrompt(next);
    };
    window.addEventListener("dailynova:ndd-guided-request", onRequest);
    return () => window.removeEventListener("dailynova:ndd-guided-request", onRequest);
  }, []);

  const submit = (outcome: NddGuidedResponse["outcome"]) => {
    if (!prompt) return;
    window.dispatchEvent(new CustomEvent<NddGuidedResponse>("dailynova:ndd-guided-response", {
      detail: { requestId: prompt.requestId, outcome, feedback: feedback.trim().slice(0, 180) },
    }));
    setPrompt(null);
    setFeedback("");
  };

  if (!prompt || import.meta.env.MODE !== "development") return null;
  return (
    <section role="dialog" aria-modal="true" aria-labelledby="ndd-guided-title"
      className="fixed inset-x-3 bottom-3 z-[250] mx-auto max-h-[78dvh] max-w-xl overflow-y-auto rounded-2xl border border-primary/40 bg-background p-4 shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">NDD guided check · {prompt.testId}</span>
        <span className="rounded-full bg-primary/10 px-2 py-1 text-xs">{prompt.screen}</span>
      </div>
      <h2 id="ndd-guided-title" className="text-lg font-semibold">{prompt.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">You're still inside Daily Nova's developer test session. Follow these steps, then report what happened.</p>
      <ol className="my-3 list-decimal space-y-2 pl-5 text-sm">
        {prompt.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}
      </ol>
      <div className="rounded-lg bg-muted/50 p-3 text-sm">
        <strong>What NDD expects:</strong> {prompt.expected}
      </div>
      <label className="mt-3 block text-sm font-medium" htmlFor="ndd-guided-feedback">Your observation / feedback (optional)</label>
      <textarea id="ndd-guided-feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)}
        maxLength={180} rows={2} placeholder="Tell NDD what happened or what needs improvement…"
        className="mt-1 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm" />
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button onClick={() => submit("PASS")}>It worked</Button>
        <Button variant="destructive" onClick={() => submit("FAIL")}>It didn't work</Button>
        <Button variant="outline" onClick={() => submit("SKIPPED")}>Can't complete</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">A confirmation is recorded as user-reported evidence. NDD will only label it independently verified when it can observe the result itself.</p>
    </section>
  );
};

const NddExclusiveRouteGuard = ({ active }: { active: boolean }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // All NDD route changes use this single React Router bridge. This keeps
  // forward navigation and the return to Diagnostics on the same code path.
  useEffect(() => {
    const navigateToNddRoute = (event: Event) => {
      const path = (event as CustomEvent<{ path?: string }>).detail?.path;
      const allowedRoutes = [
        "/__developer/diagnostics",
        "/__developer/habits-sandbox",
        "/__developer/tasks-sandbox",
        "/__developer/notes-sandbox",
        "/__developer/diary-sandbox",
        "/__developer/journal-sandbox",
      ];
      if (typeof path === "string" && allowedRoutes.includes(path)) {
        navigate(path, { replace: path === "/__developer/diagnostics" });
      }
    };
    window.addEventListener("dailynova:ndd-navigate", navigateToNddRoute);
    return () => window.removeEventListener("dailynova:ndd-navigate", navigateToNddRoute);
  }, [navigate]);

  useEffect(() => {
    if (active && !["/__developer/diagnostics", "/__developer/habits-sandbox", "/__developer/tasks-sandbox", "/__developer/notes-sandbox", "/__developer/diary-sandbox", "/__developer/journal-sandbox"].includes(location.pathname)) {
      navigate("/__developer/diagnostics", { replace: true });
    }
  }, [active, location.pathname, navigate]);
  return null;
};

// Keep one diagnostics instance mounted across every NDD route transition.
// The runner owns in-memory execution state and callbacks; unmounting it when
// the visible feature sandbox changes routes can detach the UI from that run.
const NddDiagnosticsHost = () => {
  const location = useLocation();
  if (import.meta.env.MODE !== "development") return null;

  const isDeveloperRoute = location.pathname.startsWith("/__developer/");
  if (!isDeveloperRoute) return null;

  // The same component instance remains alive while the feature sandbox is
  // visible, then becomes visible again on the diagnostics route. This avoids
  // swapping between a hidden controller instance and a second route instance.
  const isSandboxRoute = location.pathname !== "/__developer/diagnostics";

  return (
    <div
      style={isSandboxRoute ? { display: "none" } : undefined}
      aria-hidden={isSandboxRoute}
    >
      <DeveloperDiagnostics />
    </div>
  );
};

const AppChrome = ({ nddExclusive }: { nddExclusive: boolean }) => {
  const location = useLocation();
  if (nddExclusive) return null;

  // Developer sandboxes must remain isolated from normal-app prompts and
  // productivity flows. Daily Reset is a full-screen modal that can otherwise
  // cover the sandbox controls during automated or supervised NDD checks.
  const isDeveloperRoute = location.pathname.startsWith("/__developer/");

  return (
    <>
      <FormatPickerHost />
      <Navigation />
      <NotificationRouter />
      <FullScreenReminderOverlay />
      <InterstitialAdManager />
      <QuickCapture />
      {!isDeveloperRoute && <DailyReset />}
    </>
  );
};

const FullScreenReminderOverlay = () => {
  const [reminder, setReminder] = useState<ReminderActionPayload | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [snoozeMinutes, setSnoozeMinutes] = useState(10);

  useEffect(() => {
    const onReminder = (event: Event) => {
      const next = (event as CustomEvent<ReminderActionPayload>).detail;
      setReminder(next);
      setSnoozeMinutes(SNOOZE_OPTIONS.includes(Number(next.snoozeMinutes)) ? Number(next.snoozeMinutes) : 10);
    };
    window.addEventListener("dailynova:reminder-alert", onReminder);
    return () => window.removeEventListener("dailynova:reminder-alert", onReminder);
  }, []);

  useEffect(() => {
    if (!reminder) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [reminder]);

  useEffect(() => {
    if (!reminder || reminder.alertLevel !== "strong") return;
    const stopAlarm = playSound(reminder.notificationSound || "system_alarm", true);
    if (reminder.vibrationEnabled !== false) startVibration();
    return () => {
      stopAlarm();
      stopVibration();
    };
  }, [reminder]);

  if (!reminder) return null;

  const task = storage.getTasks().find((t) => t.id === reminder.taskId);
  const title = task?.title || reminder.title || "Reminder";
  const fullMemo = plainText(task?.memo || task?.description || "");
  const description = task?.description || fullMemo.split("\n").filter((line) => line.trim() && line.trim() !== title.trim()).join("\n").trim();
  const scheduledAt = task?.dueDate ? new Date(`${task.dueDate}T${task.dueTime || "00:00"}:00`) : null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Strong reminder alarm" className="fixed inset-0 z-[100] flex min-h-[100dvh] flex-col bg-background px-6 py-6 animate-fade-in">
      <header className="flex items-center justify-between border-b border-border/50 pb-4">
        <div className="flex items-center gap-2 text-primary"><AlarmClock className="h-5 w-5" /><span className="text-xs font-semibold uppercase">Strong alarm</span></div>
        <span className="text-xs text-muted-foreground">Daily Nova</span>
      </header>
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center text-center">
        <div className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="h-4 w-4" />
          <span>{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</span>
          {scheduledAt && Number.isFinite(scheduledAt.getTime()) && <><span aria-hidden="true">·</span><Clock3 className="h-4 w-4" /><span>Due {scheduledAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span></>}
        </div>
        <div className="font-mono text-6xl font-semibold tabular-nums text-foreground" aria-label={now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}>
          {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
        <div aria-hidden="true" className="my-8 flex h-10 items-center gap-1.5 text-primary">
          {Array.from({ length: 11 }, (_, i) => <span key={i} className="w-1 rounded-full bg-current animate-wave" style={{ height: `${12 + ((i * 13) % 25)}px`, animationDelay: `${i * 70}ms` }} />)}
        </div>
        <div className="mb-8 max-w-md">
          <h1 className="text-3xl font-bold text-foreground">{title}</h1>
          {description && <p className="mt-3 whitespace-pre-wrap text-base text-muted-foreground">{description}</p>}
        </div>
        <div className="w-full max-w-sm space-y-3">
          <div className="flex items-center justify-center gap-3">
            <span className="text-sm text-muted-foreground">Snooze for</span>
            <Select value={String(snoozeMinutes)} onValueChange={(value) => setSnoozeMinutes(Number(value))}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>{SNOOZE_OPTIONS.map((minutes) => <SelectItem key={minutes} value={String(minutes)}>{minutes} minutes</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button variant="outline" className="h-14 w-full gap-2 text-base" onClick={async () => { await snoozeReminder({ ...reminder, snoozeMinutes }); setReminder(null); }}>
            <BellRing className="h-5 w-5" /> Snooze
          </Button>
          <Button className="h-14 w-full gap-2 text-base" onClick={async () => { await completeReminder(reminder); setReminder(null); }}>
            <Bell className="h-5 w-5" /> Mark as completed
          </Button>
        </div>
      </main>
    </div>
  );
};


const App = () => {
  // Splash is session-scoped; app unlock remains in memory and resets on page reload.
  const [showSplash, setShowSplash] = useState(() => sessionStorage.getItem("dailynova_splash_shown") !== "true");
  const [showWelcome, setShowWelcome] = useState(false);
  const [nddExclusive, setNddExclusive] = useState(() => isNddExclusiveModeActive());
  const [isLocked, setIsLocked] = useState(() => {
    const lockEnabled = localStorage.getItem("dailynova_lock_enabled") === "true";
    return hasStoredPin("dailynova_app_pin") && lockEnabled;
  });

  useEffect(() => {
    const refreshNddLock = () => setNddExclusive(isNddExclusiveModeActive());
    window.addEventListener(NDD_SESSION_CHANGE_EVENT, refreshNddLock);
    window.addEventListener("storage", refreshNddLock);
    return () => {
      window.removeEventListener(NDD_SESSION_CHANGE_EVENT, refreshNddLock);
      window.removeEventListener("storage", refreshNddLock);
    };
  }, []);

  useEffect(() => {
    // Developer diagnostics and the isolated Tasks sandbox must not trigger
    // normal-app reminder reads, scheduling, geofences or widget synchronization.
    if (window.location.pathname.startsWith("/__developer/")) return;
    if (storage.isFirstLaunch()) setShowWelcome(true);
    notificationService.setupDailyReminders();
    rescheduleAllTaskNotifications();
    import("./lib/geo-reminders").then(({ startGeofenceEngine }) => startGeofenceEngine());
    import("./lib/widget-sync").then(({ syncWidget }) => syncWidget());
  }, []);

  useEffect(() => {
    const clearTapFocus = () => {
      const active = document.activeElement as HTMLElement | null;
      if (active && typeof active.blur === "function" && active.matches?.('button, a, [role="button"], [data-radix-collection-item]')) {
        window.setTimeout(() => {
          if (active && active.isConnected && typeof active.blur === "function") active.blur();
        }, 0);
      }
    };
    window.addEventListener("pointerup", clearTapFocus, true);
    window.addEventListener("touchend", clearTapFocus, true);
    window.addEventListener("click", clearTapFocus, true);
    return () => {
      window.removeEventListener("pointerup", clearTapFocus, true);
      window.removeEventListener("touchend", clearTapFocus, true);
      window.removeEventListener("click", clearTapFocus, true);
    };
  }, []);

  const handleSplashComplete = () => {
    sessionStorage.setItem("dailynova_splash_shown", "true");
    setShowSplash(false);
  };

  const handleWelcomeComplete = () => {
    storage.setFirstLaunchComplete();
    setShowWelcome(false);
  };

  const handleUnlock = () => {
    setIsLocked(false);
  };

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  if (showWelcome) {
    return <WelcomeScreen onComplete={handleWelcomeComplete} />;
  }

  if (isLocked) {
    return <LockScreen onUnlock={handleUnlock} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <StorageIssueNotifier />
        <BrowserRouter>
          <NddExclusiveRouteGuard active={nddExclusive} />
          <AppChrome nddExclusive={nddExclusive} />
          {/* Keep the lazy-loaded diagnostics controller in its own Suspense
              boundary so lazy feature routes cannot hide/unmount the runner. */}
          <Suspense fallback={null}>
            <NddDiagnosticsHost />
          </Suspense>
          <NddGuidedCheckOverlay />
          <Suspense fallback={<div className="container mx-auto px-4 py-8 md:pt-24" role="status"><p className="text-muted-foreground">Loading…</p></div>}>
           <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/tasks" element={<Tasks />} />
            {import.meta.env.MODE === "development" && <Route path="/__developer/tasks-sandbox" element={<Tasks nddSandbox />} />}
            {import.meta.env.MODE === "development" && <Route path="/__developer/habits-sandbox" element={<Habits nddSandbox />} />}
            {import.meta.env.MODE === "development" && <Route path="/__developer/notes-sandbox" element={<Notes nddSandbox />} />}
            {import.meta.env.MODE === "development" && <Route path="/__developer/diary-sandbox" element={<Diary nddSandbox />} />}
            {import.meta.env.MODE === "development" && <Route path="/__developer/journal-sandbox" element={<Journal nddSandbox />} />}
            <Route path="/habits" element={<Habits />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/diary" element={<PinGate storageKey="dailynova_diary_lock" pinKey="dailynova_diary_pin" title="Unlock Diary"><Diary /></PinGate>} />
            <Route path="/journal" element={<PinGate storageKey="dailynova_journal_lock" pinKey="dailynova_journal_pin" title="Unlock Journal"><Journal /></PinGate>} />
            <Route path="/quotes" element={<Quotes />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/tags" element={<Tags />} />
            <Route path="/search" element={<Search />} />
             <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            {import.meta.env.MODE === "development" && <Route path="/__developer/diagnostics" element={null} />}
            <Route path="*" element={<NotFound />} />
          </Routes>
           </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;