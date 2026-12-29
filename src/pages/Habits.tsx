import {useState, useEffect, useRef} from "react";
import { Plus, Trash2, Check, Mic, Square, Bell, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { AmPmTimePicker } from "@/components/AmPmTimePicker";
import { storage, Habit } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { notificationService } from "@/lib/notifications";
import { haptics } from "@/lib/haptics";
import { habitTrash, softDelete, restore, purge, DeletedHabit, PERMANENT_HABIT_DELETE_MESSAGE } from "@/lib/habit-trash";
import DeleteConfirmation from "@/components/DeleteConfirmation";
import { RotateCcw } from "lucide-react";
import { HabitStreakCalendar } from "@/components/HabitStreakCalendar";
import { calculateHabitStreak, getLocalDateString } from "@/lib/habit-streak";
import { ensureTagExists } from "@/lib/tags";
import { insertSpeechAtRange } from "@/lib/speech-insertion";
import { nddHabitsStore } from "@/lib/ndd/habits-adapter";

const Habits = ({ nddSandbox = false }: { nddSandbox?: boolean }) => {
  const loadHabits = () => nddSandbox ? nddHabitsStore.get() : storage.getHabits();
  const persistHabits = (items: Habit[]) => nddSandbox ? nddHabitsStore.save(items) : storage.saveHabits(items);
  const loadTrash = () => nddSandbox ? nddHabitsStore.getTrash() : habitTrash.get();
  const persistTrash = (items: DeletedHabit[]) => nddSandbox ? nddHabitsStore.saveTrash(items) : habitTrash.save(items);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [newHabit, setNewHabit] = useState("");
  const [newHabitTag, setNewHabitTag] = useState("");
  const [trash, setTrash] = useState<DeletedHabit[]>(() => loadTrash());
  const [showTrash, setShowTrash] = useState(false);
  const [purgeId, setPurgeId] = useState<string | null>(null);
  const [highlightedHabitId, setHighlightedHabitId] = useState<string | null>(null);
  const { toast } = useToast();

  const habitEditorRef = useRef<HTMLInputElement>(null);
  const habitTagRef = useRef<HTMLInputElement>(null);
  const habitSpeechTargetRef = useRef<"name" | "tag">("name");
  const capturedHabitSpeechTargetRef = useRef<typeof habitSpeechTargetRef.current | null>(null);
  const getHabitSpeechTarget = () => (capturedHabitSpeechTargetRef.current ?? habitSpeechTargetRef.current) === "tag" ? newHabitTag : newHabit;
  const getHabitSpeechRange = () => {
    const target = capturedHabitSpeechTargetRef.current ?? habitSpeechTargetRef.current;
    const editor = target === "tag" ? habitTagRef.current : habitEditorRef.current;
    const length = getHabitSpeechTarget().length;
    return { start: editor?.selectionStart ?? length, end: editor?.selectionEnd ?? length };
  };
  const applyHabitSpeech = (transcript: string, range: { start: number; end: number }, initialText: string) => {
    const value = insertSpeechAtRange(initialText, transcript, range);
    if ((capturedHabitSpeechTargetRef.current ?? habitSpeechTargetRef.current) === "tag") setNewHabitTag(value);
    else setNewHabit(value);
  };
  const { isListening, isProcessing, isSupported, startListening, stopListening, learnCorrections } = useSpeechRecognition({
    onResult: (transcript) => setNewHabit((prev) => (prev ? prev + " " + transcript : transcript)),
    getCurrentText: getHabitSpeechTarget,
    getInsertionRange: getHabitSpeechRange,
    onResultAtRange: applyHabitSpeech,
    onInterimResult: applyHabitSpeech,
  });

  const startHabitSpeech = () => {
    capturedHabitSpeechTargetRef.current = habitSpeechTargetRef.current;
    void startListening(true, "habit");
  };
  useEffect(() => {
    const raw = loadHabits();
    const normalized = raw.map(h => ({
      ...h,
      completedDates: h.completedDates.map(d => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
        const parsed = new Date(d);
        if (isNaN(parsed.getTime())) return d;
        return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
      }),
    }));
    // Newest habits first (most recently created on top)
    normalized.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    setHabits(normalized);
    persistHabits(normalized);
  }, []);

  useEffect(() => {
    const entryId = new URLSearchParams(window.location.search).get("entry");
    if (!entryId) return;
    const habit = habits.find((item) => item.id === entryId);
    if (habit) {
      setHighlightedHabitId(habit.id);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [habits]);

  const addHabit = () => {
    if (!newHabit.trim()) return;
    if (!nddSandbox) void learnCorrections(newHabit);
    if (!nddSandbox) haptics.success();
    const habit: Habit = {
      id: Date.now().toString(),
      name: newHabit,
      category: newHabitTag.trim() || undefined,
      completedDates: [],
      lastMarkedDate: undefined,
      streak: 0,
      createdAt: new Date().toISOString(),
    };
    // Prepend so the newest habit is on top
    const updatedHabits = [habit, ...habits];
    setHabits(updatedHabits);
    persistHabits(updatedHabits);
    if (newHabitTag.trim() && !nddSandbox) ensureTagExists(newHabitTag);
    setNewHabit("");
    setNewHabitTag("");
    toast({ title: "Habit added", description: "Start building your streak!" });
  };

  const toggleHabitToday = (id: string) => {
    const today = getLocalDateString();
    const updatedHabits = habits.map((habit) => {
      if (habit.id !== id) return habit;
      const isCompletedToday = habit.completedDates.includes(today);
      if (isCompletedToday) {
        const completedDates = habit.completedDates.filter((date) => date !== today);
        const streak = calculateHabitStreak(completedDates);
        return { ...habit, completedDates, lastMarkedDate: completedDates.length > 0 ? completedDates[completedDates.length - 1] : undefined, streak };
      } else {
        const completedDates = [...habit.completedDates, today].sort();
        const streak = calculateHabitStreak(completedDates);
        return { ...habit, completedDates, lastMarkedDate: today, streak };
      }
    });
    setHabits(updatedHabits);
    persistHabits(updatedHabits);
    const habit = updatedHabits.find((h) => h.id === id);
    const isNowCompleted = habit?.completedDates.includes(today);
    if (!nddSandbox) { if (isNowCompleted) haptics.success(); else haptics.light(); }
    toast({
      title: isNowCompleted ? "Great job!" : "Unmarked",
      description: isNowCompleted ? `Keep building your streak! Current: ${habit?.streak || 0} days` : "Habit unmarked for today.",
    });
  };

  const deleteHabit = async (id: string) => {
    if (!nddSandbox) await notificationService.cancelHabitReminder(id);
    const r = softDelete(habits, trash, id);
    setHabits(r.active);
    setTrash(r.trash);
    persistHabits(r.active);
    persistTrash(r.trash);
    if (!nddSandbox) haptics.warning();
    toast({ title: "Moved to Recently Deleted", description: "You can restore it anytime." });
  };

  const restoreHabit = async (id: string) => {
    const r = restore(habits, trash, id);
    setHabits(r.active);
    setTrash(r.trash);
    persistHabits(r.active);
    persistTrash(r.trash);
    if (!nddSandbox && r.restored?.reminderEnabled) {
      await notificationService.scheduleHabitReminder(r.restored.id, r.restored.name, r.restored.reminderHour ?? 8, r.restored.reminderMinute ?? 0);
    }
    if (!nddSandbox) haptics.success();
    toast({ title: "Habit restored" });
  };

  const deleteForever = () => {
    if (!purgeId) return;
    const next = purge(trash, purgeId);
    setTrash(next);
    persistTrash(next);
    setPurgeId(null);
    if (!nddSandbox) haptics.warning();
    toast({ title: "Habit permanently deleted" });
  };

  const toggleHabitReminder = async (id: string, enabled: boolean) => {
    const updatedHabits = habits.map((h) => {
      if (h.id !== id) return h;
      const updated = { ...h, reminderEnabled: enabled, reminderHour: h.reminderHour ?? 8, reminderMinute: h.reminderMinute ?? 0 };
      if (enabled) {
        if (!nddSandbox) notificationService.scheduleHabitReminder(id, h.name, updated.reminderHour!, updated.reminderMinute!);
      } else {
        if (!nddSandbox) notificationService.cancelHabitReminder(id);
      }
      return updated;
    });
    setHabits(updatedHabits);
    persistHabits(updatedHabits);
    if (!nddSandbox) { if (enabled) haptics.success(); else haptics.light(); }
  };

  const updateHabitReminderTime = async (id: string, hour: number, minute: number) => {
    const updatedHabits = habits.map((h) => {
      if (h.id !== id) return h;
      const updated = { ...h, reminderHour: hour, reminderMinute: minute };
      if (h.reminderEnabled) {
        if (!nddSandbox) notificationService.scheduleHabitReminder(id, h.name, hour, minute);
      }
      return updated;
    });
    setHabits(updatedHabits);
    persistHabits(updatedHabits);
    if (!nddSandbox) haptics.success();
  };

  const today = getLocalDateString();
  const completedToday = habits.filter((h) => h.completedDates.includes(today)).length;
  const totalHabits = habits.length;
  const completionPercentage = totalHabits > 0 ? (completedToday / totalHabits) * 100 : 0;

  return (
    <div className="container mx-auto px-4 py-8 md:pt-24 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto animate-fade-in">
        <h1 className="text-4xl font-bold mb-8 text-accent">Habit Tracker</h1>

        {/* Progress Overview */}
        <Card className="glass glow-pink p-6 mb-8">
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <span className="text-sm font-medium text-accent">Today's Progress</span>
              <span className="text-sm font-bold text-accent">{completedToday}/{totalHabits}</span>
            </div>
            <Progress value={completionPercentage} aria-label="Today's habit completion" className="h-3" />
          </div>
          <p className="text-sm text-muted-foreground text-center">
            {totalHabits === 0
              ? "Add your first habit below to start tracking today."
              : completedToday === totalHabits
                ? "Perfect! All habits completed today!"
                : `Keep going! ${totalHabits - completedToday} habit${totalHabits - completedToday !== 1 ? "s" : ""} left.`}
          </p>
        </Card>

        {/* Add Habit */}
        <Card className="glass glow-pink p-6 mb-8">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input ref={habitEditorRef}
                onFocus={() => { habitSpeechTargetRef.current = "name"; }}
                aria-label="New habit"
                placeholder="Add a new habit or use voice..."
                value={newHabit}
                onChange={(e) => setNewHabit(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && addHabit()}
                className="bg-background/50 border-border/50 focus:border-accent pr-12"
              />
              {isSupported && (
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={isListening ? "Stop voice input" : isProcessing ? "Processing voice input" : "Voice input for new habit"} title={isListening ? "Stop recording" : isProcessing ? "Processing speech" : "Start voice input"}
                  disabled={isProcessing}
                  onClick={() => (isListening ? stopListening() : startHabitSpeech())}
                  className={`absolute right-1 top-1/2 z-10 h-9 w-9 min-h-9 min-w-9 shrink-0 -translate-y-1/2 p-0 ${
                    isListening ? "animate-pulse-glow text-accent" : "text-muted-foreground hover:text-accent"
                  }`}
                >
                  {isProcessing ? <LoaderCircle className="w-4 h-4 animate-spin" /> : isListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
                </Button>
              )}
            </div>
            <Button onClick={addHabit} aria-label="Add habit" className="glow-pink">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <Input
            ref={habitTagRef}
            onFocus={() => { habitSpeechTargetRef.current = "tag"; }}
            aria-label="Optional habit tag"
            placeholder="Optional tag (e.g. Health, Learning, Faith)"
            value={newHabitTag}
            onChange={(event) => setNewHabitTag(event.target.value)}
            className="mt-3 bg-background/50 border-border/50"
          />
          {isProcessing && <div role="status" aria-live="polite" className="mt-3 flex items-center gap-2 rounded-lg bg-accent/10 px-4 py-2 text-sm text-accent"><LoaderCircle className="h-4 w-4 animate-spin" />Processing speech…</div>}
          {isListening && (
            <div className="flex items-center gap-2 mt-3 px-4 py-2 bg-accent/20 rounded-lg animate-pulse-glow">
              <div className="w-2 h-2 bg-accent rounded-full animate-pulse" />
              <span className="text-sm text-accent font-medium">Listening… tap mic to stop</span>
            </div>
          )}
        </Card>

        {/* Habits List */}
        <div className="space-y-4">
          {habits.length === 0 ? (
            <Card className="glass p-8 text-center">
              <p className="text-muted-foreground">No habits yet. Create your first habit!</p>
            </Card>
          ) : (
            habits.map((habit) => {
              const isCompletedToday = habit.completedDates.includes(today);
              const streak = calculateHabitStreak(habit.completedDates);

              return (
                <Card
                  key={habit.id}
                  data-habit-id={habit.id}
                  className={`glass p-6 group transition-all duration-300 ${isCompletedToday ? "border-success/30" : ""} ${highlightedHabitId === habit.id ? "border-primary ring-1 ring-primary/50" : ""}`}
                >
                  <div className="flex items-center gap-4">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={isCompletedToday ? "Mark as not done today" : "Mark as done today"}
                      onClick={(e) => { toggleHabitToday(habit.id); e.currentTarget.blur(); }}
                      className={`border transition-colors bg-transparent hover:bg-transparent active:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 ${isCompletedToday ? "text-success border-success/60 hover:text-success" : "text-muted-foreground border-border/50 hover:text-muted-foreground"}`}
                    >
                      <Check className="w-4 h-4" />
                    </Button>

                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">{habit.name}</h3>
                      <div className="flex gap-4 mt-1">
                        <span className={`text-xs ${isCompletedToday ? "text-success font-medium" : "text-muted-foreground"}`}>
                          {isCompletedToday ? "Done today" : "Due today"}
                        </span>
                        <HabitStreakCalendar streak={streak} completedDates={habit.completedDates} createdAt={habit.createdAt} />
                      </div>
                      
                      {/* Per-habit reminder — collapsible */}
                      <div className="flex flex-col gap-1 mt-2">
                        <div className="flex items-center gap-2">
                          <Bell className="w-3 h-3 text-muted-foreground" />
                          <Switch
                            checked={habit.reminderEnabled || false}
                            onCheckedChange={(v) => toggleHabitReminder(habit.id, v)}
                            className="scale-75"
                          />
                          <span className="text-xs text-muted-foreground">Reminder</span>
                          {habit.reminderEnabled && (
                            <button
                              onClick={() => {
                                const el = document.getElementById(`habit-time-${habit.id}`);
                                if (el) el.classList.toggle("hidden");
                              }}
                              className="text-xs text-muted-foreground hover:text-foreground ml-auto"
                            >
                              {habit.reminderHour !== undefined ? `${String(habit.reminderHour).padStart(2,'0')}:${String(habit.reminderMinute ?? 0).padStart(2,'0')}` : "Set time"} ▾
                            </button>
                          )}
                        </div>
                        {habit.reminderEnabled && (
                          <div id={`habit-time-${habit.id}`} className="ml-5 hidden">
                            <AmPmTimePicker
                              hour={String(habit.reminderHour ?? 8)}
                              minute={String(habit.reminderMinute ?? 0)}
                              onTimeChange={(h, m) => updateHabitReminderTime(habit.id, parseInt(h), parseInt(m))}
                            />
                            <p className="text-xs text-muted-foreground mt-1">Uses phone's default notification sound</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => deleteHabit(habit.id)}
                      aria-label="Delete habit"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Recently Deleted */}
        {trash.length > 0 && (
          <div className="mt-8">
            <Button variant="ghost" onClick={() => setShowTrash((v) => !v)} className="w-full justify-between text-muted-foreground">
              <span>Recently Deleted ({trash.length})</span>
              <span>{showTrash ? "▴" : "▾"}</span>
            </Button>
            {showTrash && (
              <div className="space-y-3 mt-3">
                {trash.map((habit) => (
                  <Card key={habit.id} className="glass p-4 flex items-center gap-3 opacity-80">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-foreground truncate">{habit.name}</h3>
                      <span className="text-xs text-muted-foreground">Deleted {new Date(habit.deletedAt).toLocaleDateString()}</span>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => restoreHabit(habit.id)}>
                      <RotateCcw className="w-4 h-4 mr-1" /> Restore
                    </Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setPurgeId(habit.id)}>
                      Delete Forever
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        <DeleteConfirmation
          open={purgeId !== null}
          onOpenChange={(o) => { if (!o) setPurgeId(null); }}
          onConfirm={deleteForever}
          title="Delete habit forever?"
          description={PERMANENT_HABIT_DELETE_MESSAGE}
        />
      </div>
    </div>
  );
};

export default Habits;
