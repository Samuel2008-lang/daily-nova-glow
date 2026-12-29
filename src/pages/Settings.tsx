import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Settings as SettingsIcon,
  Activity,
  Bell,
  Trash2,
  Download,
  Info,
  BookOpen,
  BookMarked,
  Lock,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Database,
  Fingerprint,
} from "lucide-react";
import { biometricService } from "@/lib/biometric";
import PinSetup from "@/components/PinSetup";
import { notificationService } from "@/lib/notifications";
import { isReminderChannelEnabled, setReminderChannelEnabled } from "@/lib/notifications";
import { cancelAllTaskNotifications, rescheduleAllTaskNotifications } from "@/lib/task-reminders";
import { exportData } from "@/lib/data-export";
import { pickFormat } from "@/components/FormatPicker";
import { AmPmTimePicker } from "@/components/AmPmTimePicker";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useToast } from "@/hooks/use-toast";
import { storage } from "@/lib/storage";
import { format } from "date-fns";
import { plainText } from "@/lib/rich-text";
import { haptics } from "@/lib/haptics";
import { hasStoredPin, savePin } from "@/lib/pin-security";
import { clearAllDailyNovaData } from "@/lib/data-management";
import BackupRestore from "@/components/BackupRestore";

const Settings = () => {
  const navigate = useNavigate();
  const [notifyDiary, setNotifyDiary] = useState(isReminderChannelEnabled("diary"));
  const [notifyJournal, setNotifyJournal] = useState(isReminderChannelEnabled("journal"));
  const [notifyHabits, setNotifyHabits] = useState(isReminderChannelEnabled("habits"));
  const [notifyTasks, setNotifyTasks] = useState(isReminderChannelEnabled("tasks"));
  const [diaryHour, setDiaryHour] = useState(localStorage.getItem("dailynova_diary_hour") || "21");
  const [diaryMinute, setDiaryMinute] = useState(localStorage.getItem("dailynova_diary_minute") || "0");
  const [journalHour, setJournalHour] = useState(localStorage.getItem("dailynova_journal_hour") || "21");
  const [journalMinute, setJournalMinute] = useState(localStorage.getItem("dailynova_journal_minute") || "0");
  const [diaryTimeOpen, setDiaryTimeOpen] = useState(false);
  const [journalTimeOpen, setJournalTimeOpen] = useState(false);
  const [lockEnabled, setLockEnabled] = useState(localStorage.getItem("dailynova_lock_enabled") === "true");
  const [diaryLock, setDiaryLock] = useState(localStorage.getItem("dailynova_diary_lock") === "true");
  const [journalLock, setJournalLock] = useState(localStorage.getItem("dailynova_journal_lock") === "true");
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinSetupTarget, setPinSetupTarget] = useState<"app" | "diary" | "journal">("app");
  const [hasDiaryPin, setHasDiaryPin] = useState(hasStoredPin("dailynova_diary_pin"));
  const [hasJournalPin, setHasJournalPin] = useState(hasStoredPin("dailynova_journal_pin"));
  const [biometricEnabled, setBiometricEnabled] = useState(localStorage.getItem("dailynova_biometric_enabled") === "true");
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricChecked, setBiometricChecked] = useState(false);
  const [biometricStatus, setBiometricStatus] = useState("Checking phone security…");
  const { toast } = useToast();

  const handlePinSetupComplete = async (newPin: string) => {
    const targetKey = pinSetupTarget === "diary"
      ? "dailynova_diary_pin"
      : pinSetupTarget === "journal"
        ? "dailynova_journal_pin"
        : "dailynova_app_pin";

    try {
      await savePin(targetKey, newPin);
      if (pinSetupTarget === "diary") {
        setHasDiaryPin(true);
        toast({ title: "Diary PIN set", description: "Diary now uses its own PIN." });
      } else if (pinSetupTarget === "journal") {
        setHasJournalPin(true);
        toast({ title: "Journal PIN set", description: "Journal now uses its own PIN." });
      } else {
        localStorage.setItem("dailynova_lock_enabled", "true");
        setLockEnabled(true);
        toast({ title: "PIN set!", description: "App lock is now enabled." });
      }
      setShowPinSetup(false);
      setPinSetupTarget("app");
    } catch {
      toast({ title: "PIN could not be saved", description: "Please try again on this device.", variant: "destructive" });
      throw new Error("PIN save failed.");
    }
  };

  // Probe device biometric availability (native only)
  useEffect(() => {
    biometricService.isAvailable().then(r => {
      setBiometricAvailable(r.available);
      setBiometricStatus(r.available ? `Ready${r.biometryType ? ` (${r.biometryType})` : ""}` : (r.reason || "Fingerprint is not available on this device."));
      if (!r.available && biometricEnabled) {
        localStorage.setItem("dailynova_biometric_enabled", "false");
        setBiometricEnabled(false);
      }
      setBiometricChecked(true);
    });
  }, [biometricEnabled]);

  const exportAllData = async () => {
    try {
      const notes = storage.getNotes();
      const tasks = storage.getTasks();
      const habits = storage.getHabits();
      const diaryEntries = storage.getDiaryEntries();
      const journalEntries = storage.getJournalEntries();
      const lines = [
        "DAILY NOVA — PERSONAL DATA EXPORT",
        `Exported: ${new Date().toLocaleString()}`,
        "",
        "NOTES",
        ...(notes.length ? notes.map((item) => [
          `• ${item.topic || "Untitled note"}${item.category ? ` [${item.category}]` : ""}`,
          plainText(item.content),
          "",
        ].join("\n")) : ["No notes saved."]),
        "",
        "TASKS",
        ...(tasks.length ? tasks.map((item) => [
          `${item.completed ? "[Completed]" : "[Pending]"} ${item.title}${item.category ? ` [${item.category}]` : ""}`,
          item.dueDate ? `Due: ${item.dueDate}${item.dueTime ? ` at ${item.dueTime}` : ""}` : "",
          plainText(item.memo || item.description || ""),
          item.checklist?.length ? `Checklist: ${item.checklist.map((entry) => `${entry.done ? "[x]" : "[ ]"} ${entry.text}`).join("; ")}` : "",
          "",
        ].filter(Boolean).join("\n")) : ["No tasks saved."]),
        "",
        "HABITS",
        ...(habits.length ? habits.map((item) => [
          `${item.name}${item.category ? ` [${item.category}]` : ""}`,
          item.description ? plainText(item.description) : "",
          `Current streak: ${item.streak}`,
          "",
        ].filter(Boolean).join("\n")) : ["No habits saved."]),
        "",
        "DIARY",
        ...(diaryEntries.length ? diaryEntries.slice().sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((item) => [
          `— ${format(new Date(item.date), "MMMM d, yyyy")}${item.category ? ` [${item.category}]` : ""} —`,
          plainText(item.content),
          "",
        ].join("\n")) : ["No diary entries saved."]),
        "",
        "JOURNAL",
        ...(journalEntries.length ? journalEntries.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).map((item) => [
          `— ${format(new Date(item.createdAt), "MMMM d, yyyy")}${item.category ? ` [${item.category}]` : ""} —`,
          plainText(item.content),
          "",
        ].join("\n")) : ["No journal entries saved."]),
      ];
      const selectedFormat = await pickFormat(["pdf", "text"], "Export personal data");
      if (!selectedFormat || selectedFormat === "image") return;
      await exportData(lines.join("\n"), selectedFormat, `dailynova-export-${new Date().toISOString().split("T")[0]}`);
      toast({ title: "Export successful", description: "Your readable data export has been created. Use Full Backup for a complete restorable copy." });
    } catch {
      toast({ title: "Export failed", description: "Could not export data.", variant: "destructive" });
    }
  };

  const exportDiary = async () => {
    const entries = storage.getDiaryEntries();
    if (!entries.length) { toast({ title: "No diary entries" }); return; }
    const content = entries
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((e) => `--- ${format(new Date(e.date), "MMMM d, yyyy")} ---\n\n${e.content}`)
      .join("\n\n\n");
    const exportFormat = await pickFormat(["pdf", "text", "json"], "Export diary");
    if (!exportFormat || exportFormat === "image") return;
    await exportData(exportFormat === "json" ? entries : content, exportFormat, `diary-export-${format(new Date(), "yyyy-MM-dd")}`);
    toast({ title: "Diary exported", description: `${entries.length} entries saved.` });
  };

  const exportJournal = async () => {
    const entries = storage.getJournalEntries();
    if (!entries.length) { toast({ title: "No journal entries" }); return; }
    const content = entries
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      .map((e) => `--- ${format(new Date(e.createdAt), "MMMM d, yyyy")} ---\n\n${e.content}`)
      .join("\n\n\n");
    const exportFormat = await pickFormat(["pdf", "text", "json"], "Export journal");
    if (!exportFormat || exportFormat === "image") return;
    await exportData(exportFormat === "json" ? entries : content, exportFormat, `journal-export-${format(new Date(), "yyyy-MM-dd")}`);
    toast({ title: "Journal exported", description: `${entries.length} entries saved.` });
  };

  const updateChannel = async (key: "diary" | "journal" | "habits" | "tasks", enabled: boolean) => {
    setReminderChannelEnabled(key, enabled);
    if (key === "diary") {
      setNotifyDiary(enabled);
      await notificationService.setupDiaryReminder();
    } else if (key === "journal") {
      setNotifyJournal(enabled);
      await notificationService.setupJournalReminder();
    } else if (key === "habits") {
      setNotifyHabits(enabled);
      if (!enabled) await notificationService.cancelAllHabitReminders();
      else {
        for (const habit of storage.getHabits()) {
          if (habit.reminderEnabled) await notificationService.scheduleHabitReminder(habit.id, habit.name, habit.reminderHour ?? 8, habit.reminderMinute ?? 0);
        }
      }
    } else {
      setNotifyTasks(enabled);
      if (enabled) await rescheduleAllTaskNotifications();
      else await cancelAllTaskNotifications();
    }
  };

  const clearAllData = async () => {
    const result = await clearAllDailyNovaData();
    if (result.failures.length > 0) {
      toast({
        title: "Some data could not be cleared",
        description: `Daily Nova removed what it could, but these areas need attention: ${result.failures.join(", ")}.`,
        variant: "destructive",
      });
      return;
    }
    toast({ title: "Daily Nova data cleared", description: "The app will restart with fresh settings. Exported files outside the app are untouched." });
    window.setTimeout(() => window.location.reload(), 900);
  };

  if (showPinSetup) {
    return (
      <PinSetup
        onComplete={handlePinSetupComplete}
        onCancel={() => { setShowPinSetup(false); setPinSetupTarget("app"); }}
      />
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:pt-24 pb-24 md:pb-8">
      <div className="max-w-2xl mx-auto animate-fade-in">
        <div className="flex items-center gap-3 mb-8">
          <SettingsIcon className="w-7 h-7 text-primary" />
          <h1 className="text-3xl font-bold text-primary">Settings</h1>
        </div>

          {import.meta.env.MODE === "development" && (
            <Card className="glass p-5 border-primary/50 bg-primary/5">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-semibold">Nova Developer Diagnostics (NDD)</h2>
              </div>
              <p className="mb-3 text-sm text-muted-foreground">Developer-only diagnostics for app health, storage, permissions, platform readiness, and runtime events. Reports stay on this device unless you manually export them.</p>
              <Button className="w-full justify-start gap-2" onClick={() => navigate("/__developer/diagnostics")}>
                <Activity className="w-4 h-4" /> Open NDD Dashboard
              </Button>
            </Card>
          )}

        <div className="space-y-5">
          {/* Reminders — unified */}
          <Card className="glass p-5">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold">Reminders</h2>
            </div>
            <div className="space-y-3">
              {/* Diary */}
              <Collapsible open={diaryTimeOpen} onOpenChange={setDiaryTimeOpen}>
                <div className="p-3 rounded-lg bg-background/30 border border-border/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="notify-diary" className="cursor-pointer text-sm font-medium">📖 Diary</Label>
                    <Switch id="notify-diary" checked={notifyDiary} onCheckedChange={(v) => {
                      void updateChannel("diary", v);
                      if (v) setDiaryTimeOpen(true);
                      notificationService.setupDiaryReminder();
                    }} />
                  </div>
                  {notifyDiary && (
                    <CollapsibleTrigger asChild>
                      <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                        {diaryTimeOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {diaryTimeOpen ? "Hide time" : "Set time"}
                      </button>
                    </CollapsibleTrigger>
                  )}
                  <CollapsibleContent>
                    <AmPmTimePicker hour={diaryHour} minute={diaryMinute} onTimeChange={(h, m) => {
                      localStorage.setItem("dailynova_diary_hour", h);
                      localStorage.setItem("dailynova_diary_minute", m);
                      setDiaryHour(h);
                      setDiaryMinute(m);
                      notificationService.setupDiaryReminder();
                    }} />
                  </CollapsibleContent>
                </div>
              </Collapsible>

              {/* Journal */}
              <Collapsible open={journalTimeOpen} onOpenChange={setJournalTimeOpen}>
                <div className="p-3 rounded-lg bg-background/30 border border-border/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="notify-journal" className="cursor-pointer text-sm font-medium">✍️ Journal</Label>
                    <Switch id="notify-journal" checked={notifyJournal} onCheckedChange={(v) => {
                      void updateChannel("journal", v);
                      if (v) setJournalTimeOpen(true);
                      notificationService.setupJournalReminder();
                    }} />
                  </div>
                  {notifyJournal && (
                    <CollapsibleTrigger asChild>
                      <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                        {journalTimeOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        {journalTimeOpen ? "Hide time" : "Set time"}
                      </button>
                    </CollapsibleTrigger>
                  )}
                  <CollapsibleContent>
                    <AmPmTimePicker hour={journalHour} minute={journalMinute} onTimeChange={(h, m) => {
                      localStorage.setItem("dailynova_journal_hour", h);
                      localStorage.setItem("dailynova_journal_minute", m);
                      setJournalHour(h);
                      setJournalMinute(m);
                      notificationService.setupJournalReminder();
                    }} />
                  </CollapsibleContent>
                </div>
              </Collapsible>

              {/* Habits */}
              <div className="p-3 rounded-lg bg-background/30 border border-border/20">
                <div className="flex items-center justify-between">
                  <Label htmlFor="notify-habits" className="cursor-pointer text-sm font-medium">🎯 Habits</Label>
                  <Switch id="notify-habits" checked={notifyHabits} onCheckedChange={(v) => {
                     void updateChannel("habits", v);
                  }} />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Per-habit times set in Habit Tracker.</p>
              </div>

              {/* Tasks */}
              <div className="p-3 rounded-lg bg-background/30 border border-border/20">
                <div className="flex items-center justify-between">
                  <Label htmlFor="notify-tasks" className="cursor-pointer text-sm font-medium">✅ Tasks</Label>
                  <Switch id="notify-tasks" checked={notifyTasks} onCheckedChange={(v) => {
                     void updateChannel("tasks", v);
                  }} />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Per-task alarms set when creating tasks.</p>
              </div>
            </div>
          </Card>

          {/* App Lock */}
          <Card className="glass p-5">
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-5 h-5 text-accent" />
              <h2 className="text-lg font-semibold">App Lock</h2>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="app-lock" className="cursor-pointer">Enable PIN Lock</Label>
                <Switch id="app-lock" checked={lockEnabled} onCheckedChange={(checked) => {
                  haptics.light();
                  if (checked) {
                    if (hasStoredPin("dailynova_app_pin")) {
                      localStorage.setItem("dailynova_lock_enabled", "true");
                      setLockEnabled(true);
                    } else {
                      setShowPinSetup(true);
                    }
                  } else {
                    localStorage.setItem("dailynova_lock_enabled", "false");
                    setLockEnabled(false);
                    localStorage.setItem("dailynova_biometric_enabled", "false");
                    setBiometricEnabled(false);
                  }
                }} />
              </div>
              {lockEnabled && (
                <>
                  <div className="rounded-lg border border-border/30 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-muted-foreground" />
                        <Label htmlFor="diary-lock" className="cursor-pointer text-sm">Lock Diary</Label>
                      </div>
                      <Switch id="diary-lock" checked={diaryLock} onCheckedChange={(v) => {
                        localStorage.setItem("dailynova_diary_lock", String(v));
                        setDiaryLock(v);
                      }} />
                    </div>
                    {diaryLock && (
                      <div className="flex items-center gap-2 pl-6">
                        <Button size="sm" variant="outline" className="text-xs h-7 flex-1" onClick={() => { setPinSetupTarget("diary"); setShowPinSetup(true); }}>
                          {hasDiaryPin ? "Change Diary PIN" : "Set custom Diary PIN"}
                        </Button>
                        {hasDiaryPin && (
                          <Button size="sm" variant="ghost" className="text-xs h-7 text-muted-foreground" onClick={() => {
                            localStorage.removeItem("dailynova_diary_pin");
                            setHasDiaryPin(false);
                            toast({ title: "Diary PIN cleared", description: "Diary now uses the app PIN." });
                          }}>
                            Use app PIN
                          </Button>
                        )}
                      </div>
                    )}
                    {diaryLock && (
                      <p className="text-[11px] text-muted-foreground pl-6">{hasDiaryPin ? "Diary uses its own PIN." : "Diary uses the app PIN. Set a custom one above for extra privacy."}</p>
                    )}
                  </div>

                  <div className="rounded-lg border border-border/30 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-muted-foreground" />
                        <Label htmlFor="journal-lock" className="cursor-pointer text-sm">Lock Journal</Label>
                      </div>
                      <Switch id="journal-lock" checked={journalLock} onCheckedChange={(v) => {
                        localStorage.setItem("dailynova_journal_lock", String(v));
                        setJournalLock(v);
                      }} />
                    </div>
                    {journalLock && (
                      <div className="flex items-center gap-2 pl-6">
                        <Button size="sm" variant="outline" className="text-xs h-7 flex-1" onClick={() => { setPinSetupTarget("journal"); setShowPinSetup(true); }}>
                          {hasJournalPin ? "Change Journal PIN" : "Set custom Journal PIN"}
                        </Button>
                        {hasJournalPin && (
                          <Button size="sm" variant="ghost" className="text-xs h-7 text-muted-foreground" onClick={() => {
                            localStorage.removeItem("dailynova_journal_pin");
                            setHasJournalPin(false);
                            toast({ title: "Journal PIN cleared", description: "Journal now uses the app PIN." });
                          }}>
                            Use app PIN
                          </Button>
                        )}
                      </div>
                    )}
                    {journalLock && (
                      <p className="text-[11px] text-muted-foreground pl-6">{hasJournalPin ? "Journal uses its own PIN." : "Journal uses the app PIN. Set a custom one above for extra privacy."}</p>
                    )}
                  </div>

                  <Button variant="outline" className="w-full" onClick={() => { setPinSetupTarget("app"); setShowPinSetup(true); }}>
                    Change App PIN
                  </Button>
                </>
              )}
              {biometricChecked && (
                <div className="flex items-center justify-between pt-2 border-t border-border/30">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <Label htmlFor="biometric-lock" className="cursor-pointer text-sm">Use Fingerprint</Label>
                      {!lockEnabled && (
                        <p className="text-[11px] text-muted-foreground">Enable PIN Lock first.</p>
                      )}
                      {lockEnabled && biometricChecked && (
                        <p className="text-[11px] text-muted-foreground">{biometricStatus}</p>
                      )}
                    </div>
                  </div>
                  <Switch
                    id="biometric-lock"
                    checked={biometricEnabled}
                    disabled={!lockEnabled || !biometricChecked}
                    onCheckedChange={async (v) => {
                      haptics.light();
                      if (v && !biometricAvailable) {
                        toast({ title: "Fingerprint unavailable", description: biometricStatus, variant: "destructive" });
                        setBiometricEnabled(false);
                        localStorage.setItem("dailynova_biometric_enabled", "false");
                        return;
                      }
                      if (v) {
                        // Verify the user can actually authenticate before enabling
                        const ok = await biometricService.authenticate("Confirm fingerprint to enable");
                        if (!ok) {
                          haptics.error();
                          toast({ title: "Couldn't verify", description: "Fingerprint not enabled.", variant: "destructive" });
                          return;
                        }
                      }
                      localStorage.setItem("dailynova_biometric_enabled", String(v));
                      setBiometricEnabled(v);
                      haptics.success();
                      toast({ title: v ? "Fingerprint enabled" : "Fingerprint disabled" });
                    }}
                  />
                </div>
              )}
              <p className="text-[11px] text-muted-foreground">Require a 4-digit PIN when opening the app{biometricAvailable ? " — or unlock with your fingerprint." : "."}</p>
            </div>
          </Card>

          {/* Data Management — grouped */}
          <Card className="glass p-5">
            <div className="flex items-center gap-2 mb-4">
              <Database className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold">Data Management</h2>
            </div>
            <div className="space-y-3">
              <BackupRestore />
              <Button onClick={exportAllData} variant="outline" className="w-full justify-start gap-2">
                <Download className="w-4 h-4" /> Export All Data
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={exportDiary} variant="outline" className="justify-start gap-2 text-sm">
                  <BookOpen className="w-4 h-4" /> Export Diary
                </Button>
                <Button onClick={exportJournal} variant="outline" className="justify-start gap-2 text-sm">
                  <BookMarked className="w-4 h-4" /> Export Journal
                </Button>
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" className="w-full gap-2">
                    <Trash2 className="w-4 h-4" /> Clear All Data
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Clear All Data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This permanently deletes Daily Nova content, settings, learning data, reminder images, saved preferences, and Daily Nova notifications where supported. It does not delete exported files outside the app or unrelated website data. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={clearAllData} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Delete Everything
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Card>

          {/* About */}
          <Card className="glass p-5">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold">About</h2>
            </div>
            <div className="space-y-1 text-sm text-muted-foreground">
              <p><strong>Daily Nova</strong> v1.2.0</p>
              <p>Your personal life system — Notes, Tasks, Habits, Diary, Journal & more.</p>
              <p className="pt-1">© 2026 Daily Nova. All rights reserved.</p>
            </div>
            <Button variant="outline" className="mt-4 w-full justify-start gap-2" onClick={() => navigate("/privacy-policy")}>
              <ShieldCheck className="w-4 h-4" /> Privacy Policy
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
