import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowLeft, CheckCircle2, AlertTriangle, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type Check = { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string };
type RuntimeEvent = { type: string; at: string };

const DeveloperDiagnostics = () => {
  const navigate = useNavigate();
  const [checks, setChecks] = useState<Check[]>([]);
  const [runtimeEvents, setRuntimeEvents] = useState<RuntimeEvent[]>([]);
  const [lastRun, setLastRun] = useState<string>("");
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const runInProgress = useRef(false);

  const runDiagnostics = useCallback(async () => {
    if (runInProgress.current) return;
    runInProgress.current = true;
    setIsRunning(true);
    setRunError("");

    const results: Check[] = [];
    const add = (id: string, label: string, ok: boolean, detail: string, warning = false) => {
      results.push({ id, label, status: ok ? "pass" : warning ? "warn" : "fail", detail });
    };

    try {
      add("runtime", "JavaScript runtime", typeof window !== "undefined", "Application runtime is available.");
      add("secure-context", "Secure context", window.isSecureContext, window.isSecureContext ? "Secure browser context." : "Some browser APIs may be unavailable outside HTTPS or localhost.", true);
      add("online", "Network connection", navigator.onLine, navigator.onLine ? "Device reports an active network connection." : "Device is currently offline.", true);

      let storageOk = false;
      const probeKey = "__dailynova_ndd_probe__";
      try {
        localStorage.setItem(probeKey, "ok");
        storageOk = localStorage.getItem(probeKey) === "ok";
      } catch {
        storageOk = false;
      } finally {
        try {
          localStorage.removeItem(probeKey);
        } catch {
          // Cleanup can fail when storage is unavailable; the check result reports that state.
        }
      }
      add("local-storage", "Local storage", storageOk, storageOk ? "A temporary write/read/remove check passed." : "Local storage could not complete a temporary write check.");

      add("indexeddb", "IndexedDB availability", typeof indexedDB !== "undefined", typeof indexedDB !== "undefined" ? "IndexedDB API is available." : "IndexedDB API is unavailable.", true);

      if (navigator.storage?.estimate) {
        try {
          const estimate = await navigator.storage.estimate();
          const usage = estimate.usage ?? 0;
          const quota = estimate.quota ?? 0;
          add("storage-estimate", "Storage estimate", quota > 0, quota > 0 ? `Approximately ${(usage / 1048576).toFixed(1)} MB used of ${(quota / 1048576).toFixed(1)} MB available to this origin.` : "The browser did not provide a storage quota estimate.", true);
        } catch {
          add("storage-estimate", "Storage estimate", false, "The browser could not provide a storage estimate.", true);
        }
      } else {
        add("storage-estimate", "Storage estimate", false, "Storage estimate API is not supported on this platform.", true);
      }

      try {
        const { Capacitor } = await import("@capacitor/core");
        const native = Capacitor.isNativePlatform();
        add("capacitor", "Capacitor runtime", true, native ? `Native platform: ${Capacitor.getPlatform()}.` : "Running as a web application.");
      } catch {
        add("capacitor", "Capacitor runtime", false, "Capacitor runtime could not be loaded.", true);
      }

      const permissionChecks = [
        { name: "Notifications permission", permission: "notifications" as PermissionName },
        { name: "Location permission", permission: "geolocation" as PermissionName },
        { name: "Microphone permission", permission: "microphone" as PermissionName },
      ];
      for (const item of permissionChecks) {
        try {
          if (!navigator.permissions?.query) throw new Error("unsupported");
          const result = await navigator.permissions.query({ name: item.permission });
          add(item.permission, item.name, result.state === "granted", `Permission state: ${result.state}. No permission prompt was requested.`, result.state !== "denied");
        } catch {
          add(item.permission, item.name, false, "Permission state cannot be queried on this platform. No permission prompt was requested.", true);
        }
      }
    } catch {
      add("diagnostics-runner", "Diagnostics runner", false, "A diagnostic check could not finish. Try running the checks again.");
      setRunError("Some checks could not finish. You can try running them again.");
    } finally {
      setChecks(results);
      setLastRun(new Date().toISOString());
      setIsRunning(false);
      runInProgress.current = false;
    }
  }, []);

  useEffect(() => {
    const record = (type: string) => setRuntimeEvents((current) => [...current.slice(-19), { type, at: new Date().toISOString() }]);
    const onError = () => record("window-error");
    const onRejection = () => record("unhandled-rejection");
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    void runDiagnostics();
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [runDiagnostics]);

  const exportReport = () => {
    const report = {
      product: "Daily Nova",
      diagnosticVersion: 1,
      generatedAt: new Date().toISOString(),
      appVersion: "1.2.0",
      buildMode: import.meta.env.MODE,
      platform: navigator.platform,
      userAgent: navigator.userAgent,
      language: navigator.language,
      checks,
      runtimeEvents,
      privacy: "This report excludes personal notes, tasks, habits, diary entries, journal entries, and attachments.",
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `daily-nova-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const passed = checks.filter((item) => item.status === "pass").length;
  const warnings = checks.filter((item) => item.status === "warn").length;
  const failed = checks.filter((item) => item.status === "fail").length;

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-semibold">Diagnostic overview</p><p className="text-sm text-muted-foreground">Technical checks only. Personal content is never read.</p></div>
          <Button onClick={() => void runDiagnostics()} variant="outline" className="gap-2" disabled={isRunning} aria-live="polite"><RefreshCw className={`h-4 w-4 ${isRunning ? "animate-spin" : ""}`} /> {isRunning ? "Checking…" : "Run checks"}</Button>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-background/50 p-3"><p className="text-2xl font-bold text-green-400">{passed}</p><p className="text-xs text-muted-foreground">Passed</p></div>
          <div className="rounded-lg bg-background/50 p-3"><p className="text-2xl font-bold text-yellow-400">{warnings}</p><p className="text-xs text-muted-foreground">Warnings</p></div>
          <div className="rounded-lg bg-background/50 p-3"><p className="text-2xl font-bold text-destructive">{failed}</p><p className="text-xs text-muted-foreground">Failed</p></div>
        </div>
        {lastRun && <p className="mt-3 text-xs text-muted-foreground">Last checked: {new Date(lastRun).toLocaleString()}</p>}
        {runError && <p role="alert" className="mt-2 text-xs text-destructive">{runError}</p>}
      </Card>

      <Card className="glass mb-4 p-4">
        <h2 className="mb-3 font-semibold">System checks</h2>
        <div className="space-y-3">
          {checks.map((item) => (
            <div key={item.id} className="flex items-start gap-3 border-b border-border/30 pb-3 last:border-0 last:pb-0">
              {item.status === "pass" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-400" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />}
              <div className="min-w-0"><p className="text-sm font-medium">{item.label}</p><p className="text-xs text-muted-foreground">{item.detail}</p></div>
              <span className="ml-auto text-xs capitalize text-muted-foreground">{item.status}</span>
            </div>
          ))}
          {!checks.length && <p className="text-sm text-muted-foreground">Running initial checks…</p>}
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
