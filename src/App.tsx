import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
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

const prefetchCoreRoutes = () => {
  void import("./pages/Notes");
  void import("./pages/Tasks");
  void import("./pages/Habits");
  void import("./pages/Diary");
  void import("./pages/Journal");
  void import("./pages/Quotes");
  void import("./pages/Settings");
  void import("./pages/Timeline");
  void import("./pages/Tags");
  void import("./pages/Search");
};

if (typeof window !== "undefined") {
  if ("requestIdleCallback" in window) {
    (window as Window & { requestIdleCallback: (cb: () => void, options?: { timeout: number }) => number })
      .requestIdleCallback(prefetchCoreRoutes, { timeout: 3000 });
  } else {
    window.setTimeout(prefetchCoreRoutes, 1500);
  }
}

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
import { AlarmClock, BellRing, Bell, CalendarDays, Clock3, Mic, MicOff, CheckCircle2 } from "lucide-react";
import { playSound, startVibration, stopVibration } from "./lib/alarm-audio";
import { plainText, RichText } from "./lib/rich-text";
import { SNOOZE_OPTIONS } from "./lib/reminder-status";
import { hasStoredPin } from "./lib/pin-security";
import { isNddExclusiveModeActive, NDD_SESSION_CHANGE_EVENT } from "./lib/ndd/session-store";
import type { NddGuidedPrompt, NddGuidedResponse } from "./lib/ndd/guided-checks";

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
    const consumePendingNddRoute = () => {
      const pending = localStorage.getItem("dailynova_pending_route");
      if (pending === "/__developer/diagnostics") {
        localStorage.removeItem("dailynova_pending_route");
        navigate(pending);
      }
    };
    const handleNddRoute = (event: Event) => {
      const route = (event as CustomEvent<{ route?: string }>).detail?.route;
      if (route === "/__developer/diagnostics") navigate(route);
    };
    consumePendingNddRoute();
    window.addEventListener("dailynova:open-route", handleNddRoute);
    const pendingRoutePoll = window.setInterval(consumePendingNddRoute, 400);
    const pendingRoutePollStop = window.setTimeout(() => window.clearInterval(pendingRoutePoll), 10_000);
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
          if (extra.nddSession) {
            const nddAction = ["pause", "resume", "stop", "open"].includes(actionId) ? actionId : "open";
            window.dispatchEvent(new CustomEvent("dailynova:ndd-notification-action", { detail: { actionId: nddAction } }));
            navigate("/__developer/diagnostics");
            return;
          }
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
      window.removeEventListener("dailynova:open-route", handleNddRoute);
      window.clearInterval(pendingRoutePoll);
      window.clearTimeout(pendingRoutePollStop);
    };
  }, [navigate]);
  return null;
};

const NddGuidedCheckOverlay = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [prompt, setPrompt] = useState<NddGuidedPrompt | null>(null);
  const [feedback, setFeedback] = useState("");
  const [promptHidden, setPromptHidden] = useState(false);
  const [promptRoute, setPromptRoute] = useState("/__developer/notes-sandbox");
  const speech = useSpeechRecognition({
    onResult: (transcript) => setFeedback((current) => [current.trim(), transcript.trim()].filter(Boolean).join(" ")),
  });
  useEffect(() => {
    const onRequest = (event: Event) => {
      const next = (event as CustomEvent<NddGuidedPrompt>).detail;
      if (!next?.requestId) return;
      setFeedback("");
      setPromptRoute(window.location.pathname);
      setPromptHidden(false);
      setPrompt(next);
    };
    window.addEventListener("dailynova:ndd-guided-request", onRequest);
    return () => window.removeEventListener("dailynova:ndd-guided-request", onRequest);
  }, []);
  useEffect(() => {
    if (!prompt) return;
    if (location.pathname === promptRoute) {
      setPromptHidden(false);
    } else if (location.pathname === "/__developer/diagnostics") {
      // Browser Back from a guided feature screen should pause, not strand the
      // user on the runner while the prompt is still waiting for an answer.
      window.dispatchEvent(new Event("dailynova:ndd-pause-session"));
      setPromptHidden(true);
    } else if (!location.pathname.startsWith("/__developer/")) {
      setPromptHidden(true);
    }
  }, [location.pathname, prompt?.requestId, promptRoute]);
  const submit = (outcome: NddGuidedResponse["outcome"]) => {
    if (!prompt) return;
    if (speech.isListening) speech.stopListening();
    window.dispatchEvent(new CustomEvent<NddGuidedResponse>("dailynova:ndd-guided-response", {
      detail: { requestId: prompt.requestId, outcome, feedback: feedback.trim().slice(0, 180) },
    }));
    setPrompt(null);
    setPromptHidden(false);
    setFeedback("");
  };
  const pauseAndLeave = () => {
    if (speech.isListening) speech.stopListening();
    window.dispatchEvent(new Event("dailynova:ndd-pause-session"));
    setPromptHidden(true);
  };
  if (!prompt) return null;
  if (promptHidden) return (
    <Button className="fixed bottom-20 right-4 z-[260] shadow-xl" onClick={() => {
      navigate(promptRoute);
      window.dispatchEvent(new Event("dailynova:ndd-resume-session"));
      setPromptHidden(false);
    }}>Resume pending NDD check</Button>
  );
  return (
    <section role="dialog" aria-modal="true" aria-labelledby="ndd-guided-title"
      className="fixed inset-x-3 bottom-3 z-[250] mx-auto max-h-[78dvh] max-w-xl overflow-y-auto rounded-2xl border border-primary/40 bg-background p-4 shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">NDD guided check · {prompt.testId}</span>
        <span className="rounded-full bg-primary/10 px-2 py-1 text-xs">{prompt.screen}</span>
      </div>
      <h2 id="ndd-guided-title" className="text-lg font-semibold">{prompt.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Follow these steps, then report what happened. You can pause and leave without losing this question.</p>
      <ol className="my-3 list-decimal space-y-2 pl-5 text-sm">{prompt.instructions.map((instruction, index) => <li key={index}>{instruction}</li>)}</ol>
      <div className="rounded-lg bg-muted/50 p-3 text-sm"><strong>What NDD expects:</strong> {prompt.expected}</div>
      <label className="mt-3 block text-sm font-medium" htmlFor="ndd-guided-feedback">Your observation / feedback (optional)</label>
      <textarea id="ndd-guided-feedback" value={feedback} onChange={(event) => setFeedback(event.target.value)}
        maxLength={180} rows={2} placeholder="Tell NDD what happened or what needs improvement…"
        className="mt-1 w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm" />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={!speech.isSupported || speech.isProcessing} onClick={() => {
          if (speech.isListening) speech.stopListening(); else void speech.startListening();
        }}>
          {speech.isListening ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
          {speech.isListening ? "Stop dictation" : speech.isProcessing ? "Processing voice…" : "Dictate feedback"}
        </Button>
        {!speech.isSupported && <span className="text-xs text-muted-foreground">Voice feedback is unavailable in this browser; you can type instead.</span>}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button disabled={speech.isListening || speech.isProcessing} onClick={() => submit("PASS")}>It worked</Button>
        <Button variant="destructive" disabled={speech.isListening || speech.isProcessing} onClick={() => submit("FAIL")}>It didn't work</Button>
        <Button variant="outline" disabled={speech.isListening || speech.isProcessing} onClick={() => submit("SKIPPED")}>Can't complete</Button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Your answer is recorded as user-reported evidence, not independent browser proof.</p>
        <Button type="button" size="sm" variant="ghost" onClick={pauseAndLeave}>Pause &amp; leave testing</Button>
      </div>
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
    const allowedRoutes = ["/__developer/diagnostics", "/__developer/habits-sandbox", "/__developer/tasks-sandbox", "/__developer/notes-sandbox", "/__developer/diary-sandbox", "/__developer/journal-sandbox"];
    if (active && !allowedRoutes.includes(location.pathname)) {
      window.dispatchEvent(new Event("dailynova:ndd-pause-session"));
    }
  }, [active, location.pathname]);
  return null;
};

// Keep one diagnostics instance mounted across every NDD route transition.
// The runner owns in-memory execution state and callbacks; unmounting it when
// the visible feature sandbox changes routes can detach the UI from that run.
const NddDiagnosticsHost = () => {
  const location = useLocation();
  const [hasMounted, setHasMounted] = useState(() => location.pathname.startsWith("/__developer/"));
  useEffect(() => {
    if (location.pathname.startsWith("/__developer/")) setHasMounted(true);
  }, [location.pathname]);
  if (!hasMounted) return null;
  const isDiagnosticsRoute = location.pathname === "/__developer/diagnostics";
  return (
    <div style={!isDiagnosticsRoute ? { display: "none" } : undefined} aria-hidden={!isDiagnosticsRoute}>
      <DeveloperDiagnostics />
    </div>
  );
};
const NativeBackNavigation = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const routeStack = useRef<string[]>([location.pathname]);

  useEffect(() => {
    const stack = routeStack.current;
    if (stack[stack.length - 1] !== location.pathname) {
      const previousIndex = stack.lastIndexOf(location.pathname);
      if (previousIndex >= 0) stack.splice(previousIndex + 1);
      else stack.push(location.pathname);
    }

    const handleHardwareBack = () => {
      if (location.pathname === "/") return;
      if (routeStack.current.length > 1) {
        routeStack.current.pop();
        navigate(routeStack.current[routeStack.current.length - 1] || "/", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    };
    window.addEventListener("dailynova:hardware-back", handleHardwareBack);
    return () => window.removeEventListener("dailynova:hardware-back", handleHardwareBack);
  }, [location.pathname, navigate]);

  return null;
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
  const memo = task?.memo || task?.description || "";
  const description = memo.split("\n")
    .filter((line) => plainText(line).trim() && plainText(line).trim() !== title.trim())
    .join("\n").trim();
  const scheduledAt = task?.dueDate ? new Date(`${task.dueDate}T${task.dueTime || "00:00"}:00`) : null;

  return (
    <div role="dialog" aria-modal="true" aria-label="Strong reminder alarm"
      className="fixed inset-0 z-[100] flex min-h-[100dvh] items-center justify-center overflow-y-auto bg-gradient-to-b from-background via-background to-primary/10 px-4 py-6 animate-fade-in">
      <section className="my-auto w-full max-w-xl overflow-hidden rounded-3xl border border-primary/20 bg-card shadow-2xl">
        <header className="bg-primary/10 px-5 py-5 sm:px-7">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                <AlarmClock className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Daily Nova</p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">Strong reminder</p>
              </div>
            </div>
            <span className="rounded-full border border-primary/25 bg-background/70 px-3 py-1 text-xs font-semibold text-primary">Alarm active</span>
          </div>
          <div className="mt-6 text-center">
            <p className="text-sm text-muted-foreground">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</p>
            <div className="mt-2 font-mono text-5xl font-bold tabular-nums tracking-tight text-foreground sm:text-6xl"
              aria-label={now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}>
              {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
            {scheduledAt && Number.isFinite(scheduledAt.getTime()) && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                Scheduled for {scheduledAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </p>
            )}
          </div>
        </header>

        <main className="px-5 py-6 sm:px-7">
          <div className="mx-auto max-w-md text-center">
            <div className="mb-4 flex justify-center" aria-hidden="true">
              <div className="flex h-10 items-center gap-1.5 text-primary">
                {Array.from({ length: 9 }, (_, index) => (
                  <span key={index} className="w-1.5 rounded-full bg-current animate-wave"
                    style={{ height: (12 + ((index * 13) % 24)) + "px", animationDelay: (index * 70) + "ms" }} />
                ))}
              </div>
            </div>
            <h1 className="text-2xl font-bold leading-tight text-foreground sm:text-3xl">{title}</h1>
            {description && <RichText text={description} className="mt-3 text-sm leading-relaxed text-muted-foreground" />}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Reminder type</p>
              <p className="mt-1 text-sm font-semibold text-foreground">Strong alarm</p>
            </div>
            <div className="rounded-2xl border border-border/60 bg-muted/40 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Scheduled time</p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {scheduledAt && Number.isFinite(scheduledAt.getTime())
                  ? scheduledAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
                  : "Now"}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-border/60 p-4">
            <label className="mb-2 block text-sm font-semibold text-foreground" htmlFor="reminder-snooze-duration">Snooze duration</label>
            <Select value={String(snoozeMinutes)} onValueChange={(value) => setSnoozeMinutes(Number(value))}>
              <SelectTrigger id="reminder-snooze-duration" className="h-11 w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{SNOOZE_OPTIONS.map((minutes) => <SelectItem key={minutes} value={String(minutes)}>{minutes} minutes</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="outline" className="h-12 gap-2 text-base" onClick={async () => {
              await snoozeReminder({ ...reminder, snoozeMinutes });
              setReminder(null);
            }}>
              <BellRing className="h-5 w-5" /> Snooze
            </Button>
            <Button className="h-12 gap-2 text-base" onClick={() => {
              const completedReminder = reminder;
              setReminder(null);
              void completeReminder(completedReminder);
            }}>
              <CheckCircle2 className="h-5 w-5" /> Mark as completed
            </Button>
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">Completing this reminder will stop its future alerts.</p>
        </main>
      </section>
    </div>
  );};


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
    // Initialize channels/permissions before reconciling task alarms. Running
    // these concurrently can race the notification permission request against
    // task scheduling on a fresh install or immediately after a reboot.
    const initializeReminderSchedules = async () => {
      await notificationService.setupDailyReminders();
      await rescheduleAllTaskNotifications();
    };
    void initializeReminderSchedules().catch((error) => {
      console.error("Failed to initialize reminder schedules:", error);
    });
    // Fetch the main screens shortly after startup so first navigation is quick.
    window.setTimeout(() => {
      void Promise.allSettled([
        import("./pages/Notes"), import("./pages/Tasks"), import("./pages/Habits"),
        import("./pages/Diary"), import("./pages/Journal"), import("./pages/Quotes"),
        import("./pages/Timeline"), import("./pages/Search"), import("./pages/Settings"),
      ]);
    }, 1500);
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
          <NddExclusiveRouteGuard active={nddExclusive} />\n          <NativeBackNavigation />
          <AppChrome nddExclusive={nddExclusive} />
          {/* Keep the lazy-loaded diagnostics controller in its own Suspense
              boundary so lazy feature routes cannot hide/unmount the runner. */}
          <Suspense fallback={null}>
            <NddDiagnosticsHost />
          </Suspense>
          <NddGuidedCheckOverlay />
          <Suspense fallback={<div className="flex min-h-[60vh] items-center justify-center" role="status"><p className="text-muted-foreground">Loading…</p></div>}>
           <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/__developer/tasks-sandbox" element={<Tasks nddSandbox />} />
            <Route path="/__developer/habits-sandbox" element={<Habits nddSandbox />} />
            <Route path="/__developer/notes-sandbox" element={<Notes nddSandbox />} />
            <Route path="/__developer/diary-sandbox" element={<Diary nddSandbox />} />
            <Route path="/__developer/journal-sandbox" element={<Journal nddSandbox />} />
            <Route path="/habits" element={<Habits />} />
            <Route path="/timeline" element={<Timeline />} />
            <Route path="/diary" element={<PinGate storageKey="dailynova_diary_lock" pinKey="dailynova_diary_pin" title="Unlock Diary"><Diary /></PinGate>} />
            <Route path="/journal" element={<PinGate storageKey="dailynova_journal_lock" pinKey="dailynova_journal_pin" title="Unlock Journal"><Journal /></PinGate>} />
            <Route path="/quotes" element={<Quotes />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/tags" element={<Tags />} />
            <Route path="/search" element={<Search />} />
             <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/__developer/diagnostics" element={null} />
            <Route path="*" element={<NotFound />} />
          </Routes>
           </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;