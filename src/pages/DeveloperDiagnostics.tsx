import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowLeft, CheckCircle2, AlertTriangle, Download, RefreshCw, Play, Pause, Square, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Check = { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string };
type RuntimeEvent = { type: string; at: string };
type Test = { id: string; label: string; run: () => Promise<Check> | Check };

const withTimeout = async <T,>(work: Promise<T>, ms = 5000): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<T>((_, reject) => { timer = setTimeout(() => reject(new Error("Timed out")), ms); }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

const makeCheck = (id: string, label: string, ok: boolean, detail: string, warning = false): Check => ({
  id, label, status: ok ? "pass" : warning ? "warn" : "fail", detail,
});

const tests: Test[] = [
  { id: "runtime", label: "JavaScript runtime", run: () => makeCheck("runtime", "JavaScript runtime", typeof window !== "undefined", "Application runtime is available.") },
  { id: "secure-context", label: "Secure context", run: () => makeCheck("secure-context", "Secure context", window.isSecureContext, window.isSecureContext ? "Secure browser context." : "Some browser APIs may be unavailable outside HTTPS or localhost.", true) },
  { id: "online", label: "Network connection", run: () => makeCheck("online", "Network connection", navigator.onLine, navigator.onLine ? "Device reports an active network connection." : "Device is currently offline.", true) },
  { id: "local-storage", label: "Local storage", run: () => {
    const key = "__dailynova_ndd_probe__";
    let ok = false;
    try { localStorage.setItem(key, "ok"); ok = localStorage.getItem(key) === "ok"; }
    catch { ok = false; }
    finally { try { localStorage.removeItem(key); } catch { /* Report unavailable storage without touching app data. */ } }
    return makeCheck("local-storage", "Local storage", ok, ok ? "Temporary write/read/remove test passed." : "Local storage could not complete a temporary write test.");
  } },
  { id: "indexeddb", label: "IndexedDB", run: () => makeCheck("indexeddb", "IndexedDB availability", typeof indexedDB !== "undefined", typeof indexedDB !== "undefined" ? "IndexedDB API is available." : "IndexedDB API is unavailable.", true) },
  { id: "storage-estimate", label: "Storage estimate", run: async () => {
    if (!navigator.storage?.estimate) return makeCheck("storage-estimate", "Storage estimate", false, "Storage estimate API is unsupported on this platform.", true);
    try {
      const estimate = await withTimeout(navigator.storage.estimate());
      const usage = estimate.usage ?? 0;
      const quota = estimate.quota ?? 0;
      return makeCheck("storage-estimate", "Storage estimate", quota > 0, quota > 0 ? `Approximately ${(usage / 1048576).toFixed(1)} MB used of ${(quota / 1048576).toFixed(1)} MB available to this origin.` : "The browser did not provide a storage quota estimate.", true);
    } catch { return makeCheck("storage-estimate", "Storage estimate", false, "Storage estimate failed or timed out.", true); }
  } },
  { id: "capacitor", label: "Capacitor runtime", run: async () => {
    try {
      const { Capacitor } = await withTimeout(import("@capacitor/core"));
      return makeCheck("capacitor", "Capacitor runtime", true, Capacitor.isNativePlatform() ? `Native platform: ${Capacitor.getPlatform()}.` : "Running as a web application.");
    } catch { return makeCheck("capacitor", "Capacitor runtime", false, "Capacitor runtime could not be loaded or timed out.", true); }
  } },
  ...([
    { name: "Notifications permission", permission: "notifications" as PermissionName },
    { name: "Location permission", permission: "geolocation" as PermissionName },
    { name: "Microphone permission", permission: "microphone" as PermissionName },
  ]).map(({ name, permission }) => ({
    id: permission,
    label: name,
    run: async (): Promise<Check> => {
      try {
        if (!navigator.permissions?.query) throw new Error("Unsupported");
        const result = await withTimeout(navigator.permissions.query({ name: permission }));
        return makeCheck(permission, name, result.state === "granted", `Permission state: ${result.state}. No permission prompt was requested.`, result.state !== "denied");
      } catch {
        return makeCheck(permission, name, false, "Permission query is unsupported, failed, or timed out. No permission prompt was requested.", true);
      }
    },
  })),
];

const DeveloperDiagnostics = () => {
  const navigate = useNavigate();
  const [checks, setChecks] = useState<Check[]>([]);
  const [runtimeEvents, setRuntimeEvents] = useState<RuntimeEvent[]>([]);
  const [lastRun, setLastRun] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [runError, setRunError] = useState("");
  const [mode, setMode] = useState<"manual" | "continuous">("manual");
  const [nextIndex, setNextIndex] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const activeRef = useRef(false);
  const pausedRef = useRef(false);
  const stopRef = useRef(false);
  const indexRef = useRef(0);

  const executeOne = useCallback(async (index: number) => {
    const test = tests[index];
    if (!test) return;
    try {
      const result = await withTimeout(Promise.resolve(test.run()), 7000);
      setChecks((current) => [...current.filter((item) => item.id !== result.id), result]);
    } catch {
      setChecks((current) => [...current.filter((item) => item.id !== test.id), makeCheck(test.id, test.label, false, "This check failed or timed out.")]);
    }
    setLastRun(new Date().toISOString());
    indexRef.current = index + 1;
    setNextIndex(index + 1);
    if (index + 1 >= tests.length) setSessionComplete(true);
  }, []);

  const startManual = useCallback(async () => {
    if (activeRef.current || indexRef.current >= tests.length) return;
    activeRef.current = true;
    setIsRunning(true);
    setRunError("");
    try { await executeOne(indexRef.current); }
    catch { setRunError("The selected test could not run. Try again."); }
    finally { activeRef.current = false; setIsRunning(false); }
  }, [executeOne]);

  const runContinuous = useCallback(async () => {
    if (activeRef.current) return;
    activeRef.current = true;
    stopRef.current = false;
    pausedRef.current = false;
    setIsRunning(true);
    setIsPaused(false);
    setRunError("");
    try {
      while (!stopRef.current) {
        if (pausedRef.current) {
          await new Promise((resolve) => setTimeout(resolve, 120));
          continue;
        }
        const index = indexRef.current >= tests.length ? 0 : indexRef.current;
        if (index === 0 && indexRef.current >= tests.length) setSessionComplete(false);
        await executeOne(index);
        if (!stopRef.current && !pausedRef.current) await new Promise((resolve) => setTimeout(resolve, 120));
      }
    } catch {
      setRunError("Continuous testing encountered an unexpected error and stopped.");
    } finally {
      activeRef.current = false;
      setIsRunning(false);
      setIsPaused(false);
      pausedRef.current = false;
    }
  }, [executeOne]);

  const pauseContinuous = () => { pausedRef.current = true; setIsPaused(true); };
  const resumeContinuous = () => { pausedRef.current = false; setIsPaused(false); };
  const stopContinuous = () => { stopRef.current = true; pausedRef.current = false; setIsPaused(false); };

  const resetSession = () => {
    if (activeRef.current) return;
    indexRef.current = 0;
    setNextIndex(0);
    setChecks([]);
    setLastRun("");
    setRunError("");
    setSessionComplete(false);
  };

  useEffect(() => {
    const record = (type: string) => setRuntimeEvents((current) => [...current.slice(-19), { type, at: new Date().toISOString() }]);
    const onError = () => record("window-error");
    const onRejection = () => record("unhandled-rejection");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      stopRef.current = true;
    };
  }, []);

  const exportReport = () => {
    const report = {
      product: "Daily Nova", diagnosticVersion: 2, generatedAt: new Date().toISOString(),
      appVersion: "1.2.0", buildMode: import.meta.env.MODE, platform: navigator.platform,
      userAgent: navigator.userAgent, language: navigator.language, checks, runtimeEvents,
      privacy: "This report excludes personal notes, tasks, habits, diary entries, journal entries, and attachments.",
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `daily-nova-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const passed = checks.filter((item) => item.status === "pass").length;
  const warnings = checks.filter((item) => item.status === "warn").length;
  const failed = checks.filter((item) => item.status === "fail").length;
  const progress = checks.length;

  if (import.meta.env.MODE !== "development") return null;

  return (
    <main className="container mx-auto max-w-3xl px-4 py-8 pb-24 md:pt-24">
      <div className="mb-6 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => {
          const historyIndex = window.history.state?.idx;
          if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
          else navigate("/");
        }} aria-label="Go back"><ArrowLeft className="h-5 w-5" /></Button>
        <div>
          <div className="flex items-center gap-2 text-primary"><Activity className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wider">Developer tools</span></div>
          <h1 className="text-2xl font-bold">Nova Developer Diagnostics</h1>
        </div>
      </div>

      <Card className="glass mb-4 p-4">
        <div className="mb-3"><p className="font-semibold">Diagnostic overview</p><p className="text-sm text-muted-foreground">Technical checks only. Personal content is never read.</p></div>
        <div className="mb-4 flex gap-2">
          <Button size="sm" variant={mode === "manual" ? "default" : "outline"} disabled={isRunning} onClick={() => { setMode("manual"); resetSession(); }}>Step-by-step</Button>
          <Button size="sm" variant={mode === "continuous" ? "default" : "outline"} disabled={isRunning} onClick={() => { setMode("continuous"); resetSession(); }}>Continuous</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mode === "manual" ? (
            <>
              <Button onClick={() => void startManual()} disabled={isRunning || sessionComplete} className="gap-2"><Play className="h-4 w-4" />{progress === 0 ? "Start test" : "Next test"}</Button>
              <Button variant="outline" onClick={resetSession} disabled={isRunning}><RefreshCw className="h-4 w-4" /> Reset</Button>
            </>
          ) : (
            <>
              {!isRunning ? <Button onClick={() => void runContinuous()} className="gap-2"><Play className="h-4 w-4" />{progress ? "Resume testing" : "Start continuous testing"}</Button> : isPaused ? <Button onClick={resumeContinuous} className="gap-2"><Play className="h-4 w-4" />Resume</Button> : <Button onClick={pauseContinuous} className="gap-2"><Pause className="h-4 w-4" />Pause</Button>}
              <Button variant="outline" onClick={stopContinuous} disabled={!isRunning} className="gap-2"><Square className="h-4 w-4" />Stop</Button>
            </>
          )}
          {isRunning && <span className="text-xs text-muted-foreground">{isPaused ? "Paused" : "Testing…"}</span>}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          <span className="text-green-400">{passed} passed</span><span className="text-yellow-400">{warnings} warnings</span><span className="text-destructive">{failed} failed</span>
          <span className="text-muted-foreground">{progress}/{tests.length} checks completed</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-background/70"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(progress / tests.length) * 100}%` }} /></div>
        {nextIndex < tests.length && mode === "manual" && <p className="mt-2 text-xs text-muted-foreground">Next: {tests[nextIndex].label}</p>}
        {sessionComplete && mode === "manual" && <p className="mt-2 text-xs text-green-400">All checks completed. Reset to run them again.</p>}
        {lastRun && <p className="mt-2 text-xs text-muted-foreground">Last checked: {new Date(lastRun).toLocaleString()}</p>}
        {runError && <p role="alert" className="mt-2 text-xs text-destructive">{runError}</p>}
      </Card>

      <Card className="glass mb-4 p-4">
        <h2 className="mb-3 font-semibold">System checks</h2>
        <div className="space-y-3">
          {tests.map((test) => {
            const item = checks.find((check) => check.id === test.id);
            const current = isRunning && !isPaused && nextIndex === tests.indexOf(test);
            return <div key={test.id} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0 last:pb-0">
              {item?.status === "pass" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />}
              <div className="min-w-0 flex-1"><p className="text-sm font-medium">{test.label}</p><p className="text-xs text-muted-foreground">{item ? item.detail : current ? "Testing…" : "Not tested yet."}</p></div>
              <span className="text-xs capitalize text-muted-foreground">{item?.status || (current ? "running" : "pending")}</span>
            </div>;
          })}
        </div>
      </Card>

      <Card className="glass mb-4 p-4">
        <h2 className="font-semibold">Runtime events</h2>
        <p className="mb-3 text-xs text-muted-foreground">Only event types and timestamps are kept in memory. Error messages and personal content are not collected.</p>
        <p className="text-sm">{runtimeEvents.length} event(s) captured this session</p>
        {runtimeEvents.slice(-5).map((event, index) => <p key={`${event.at}-${index}`} className="mt-1 text-xs text-muted-foreground">{event.type} · {new Date(event.at).toLocaleTimeString()}</p>)}
      </Card>

      <Button className="w-full gap-2" onClick={exportReport} disabled={!checks.length}><Download className="h-4 w-4" /> Export diagnostic report</Button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Developer-only preview. Reports are exported only when you press the button.</p>
    </main>
  );
};

export default DeveloperDiagnostics;
