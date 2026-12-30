import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Bell, BellRing, AlarmClock, Repeat as RepeatIcon, Star, Search, ListChecks, Image as ImageIcon, RotateCcw, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { storage, Task } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { haptics } from "@/lib/haptics";
import { cancelTaskNotifications, scheduleTaskNotifications } from "@/lib/task-reminders";
import { reminderImages, StoredImage } from "@/lib/reminder-images";
import { colorValue } from "@/lib/reminder-constants";
import { restartGeofenceEngine } from "@/lib/geo-reminders";
import { syncWidget } from "@/lib/widget-sync";
import { RichText, plainText } from "@/lib/rich-text";
import SwipeRow from "@/components/SwipeRow";
import ReminderEditor, { type ReminderEditorPayload } from "@/components/ReminderEditor";
import DeleteConfirmation from "@/components/DeleteConfirmation";
import { getReminderBucket, getReminderNavigationTarget, shouldShowReminderCount } from "@/lib/reminder-status";
import { readNddTaskFixtures, writeNddTaskFixtures } from "@/lib/ndd/tasks-adapter";

const formatTime = (time?: string) => {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${period}`;
};

const repeatLabel = (t: Task) => {
  if (!t.repeat || t.repeat.unit === "none") return null;
  const n = t.repeat.every;
  return n === 1 ? `Every ${t.repeat.unit}` : `Every ${n} ${t.repeat.unit}s`;
};

const sortByDue = (items: Task[]) =>
  [...items].sort((a, b) => {
    const aT = a.dueDate && a.dueTime ? new Date(`${a.dueDate}T${a.dueTime}`).getTime() : Number.MAX_SAFE_INTEGER;
    const bT = b.dueDate && b.dueTime ? new Date(`${b.dueDate}T${b.dueTime}`).getTime() : Number.MAX_SAFE_INTEGER;
    return aT - bT;
  });

const sortNewest = (items: Task[]) =>
  [...items].sort((a, b) => new Date(b.completedAt || b.createdAt).getTime() - new Date(a.completedAt || a.createdAt).getTime());

const Tasks = ({ nddSandbox = false }: { nddSandbox?: boolean }) => {
  const readTasks = () => nddSandbox ? readNddTaskFixtures() : storage.getTasks();
  const saveTasks = (items: Task[]) => { if (nddSandbox) writeNddTaskFixtures(items); else storage.saveTasks(items); };
  const [tasks, setTasks] = useState<Task[]>(readTasks);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [initialTitle, setInitialTitle] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("today");
  const [attentionFilter, setAttentionFilter] = useState<"all" | "missed" | "paused" | "unscheduled">("all");
  const [thumbCache, setThumbCache] = useState<Record<string, string>>({});
  const { toast } = useToast();
  const saveInProgressRef = useRef(false);

  // Notification actions can complete reminders outside this screen. Refresh
  // the visible list when the native alarm overlay commits that change.
  useEffect(() => {
    if (nddSandbox) return;
    const refreshTasks = () => setTasks(storage.getTasks());
    window.addEventListener("dailynova:tasks-updated", refreshTasks);
    window.addEventListener("focus", refreshTasks);
    return () => {
      window.removeEventListener("dailynova:tasks-updated", refreshTasks);
      window.removeEventListener("focus", refreshTasks);
    };
  }, [nddSandbox]);

  useEffect(() => {
    const entryId = new URLSearchParams(window.location.search).get("entry");
    if (!entryId) return;
    const task = tasks.find((item) => item.id === entryId);
    if (task) {
      setSearch(task.title);
      const target = getReminderNavigationTarget(task);
      setTab(target.tab);
      setAttentionFilter(target.attentionFilter);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [tasks]);

  // Keep the home-screen widget and offline geofences in sync with reminders.
  useEffect(() => {
    if (nddSandbox) return;
    syncWidget();
    restartGeofenceEngine();
  }, [tasks, nddSandbox]);

  // Preload first thumbnail per task
  useEffect(() => {
    if (nddSandbox) return;
    const ids = tasks.map((t) => t.imageIds?.[0]).filter((id): id is string => !!id && !thumbCache[id]);
    if (!ids.length) return;
    reminderImages.getMany(ids).then((imgs) => {
      setThumbCache((prev) => {
        const next = { ...prev };
        imgs.forEach((i: StoredImage) => { next[i.id] = i.thumb; });
        return next;
      });
    });
  }, [tasks, thumbCache, nddSandbox]);

  const openNewEditor = () => {
    saveInProgressRef.current = false;
    setEditingTask(null);
    setInitialTitle("");
    setEditorOpen(true);
  };

  const openEditFor = (t: Task) => {
    saveInProgressRef.current = false;
    haptics.light();
    setEditingTask(t);
    setInitialTitle("");
    setEditorOpen(true);
  };

  const handleSaveReminder = (data: ReminderEditorPayload) => {
    // A ref closes the double-tap window before React has time to rerender.
    if (saveInProgressRef.current) return;
    saveInProgressRef.current = true;

    const editing = editingTask;
    let savedTask: Task;
    if (editing) {
      savedTask = { ...editing, ...data, title: data.title };
      const nextTasks = tasks.map((item) => item.id === editing.id ? savedTask : item);
      setTasks(nextTasks);
      saveTasks(nextTasks);
      toast({ title: "Reminder updated" });
    } else {
      const id = typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      savedTask = {
        id,
        ...data,
        title: data.title,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      const nextTasks = [savedTask, ...tasks];
      setTasks(nextTasks);
      saveTasks(nextTasks);
      // A reminder created near midnight may be due tomorrow. Move to the
      // matching list so the newly saved reminder is immediately visible.
      const savedBucket = getReminderBucket(savedTask);
      if (savedBucket === "today" || savedBucket === "upcoming") {
        setTab(savedBucket);
      }
      toast({
        title: "Reminder saved",
        description: data.dueDate ? `${data.dueDate} at ${formatTime(data.dueTime)}` : "Saved without time",
      });
    }

    // Close immediately after the local save. Native scheduling is reconciled
    // asynchronously and must not hold the editor open while Android responds.
    setEditingTask(null);
    setEditorOpen(false);
    if (!nddSandbox) {
      const scheduling = data.dueDate && data.dueTime
        ? scheduleTaskNotifications(savedTask)
        : editing ? cancelTaskNotifications(editing) : Promise.resolve();
      void scheduling.catch((error) => {
        console.error("Reminder saved, but notification scheduling needs attention:", error);
        toast({ title: "Reminder saved", description: "Notification scheduling could not be confirmed. Check reminder permissions.", variant: "destructive" });
      });
    }
  };

  const toggleTask = async (id: string) => {
    const target = tasks.find((t) => t.id === id);
    const nowIso = new Date().toISOString();
    const next = tasks.map((t) =>
      t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? nowIso : undefined } : t
    );
    setTasks(next);
    saveTasks(next);
    if (nddSandbox) return;
    if (target && !target.completed) {
      haptics.success();
      await cancelTaskNotifications(target);
    } else {
      haptics.light();
      const updated = next.find((t) => t.id === id);
      if (updated?.dueDate && updated?.dueTime) await scheduleTaskNotifications(updated);
    }
  };

  const toggleReminderEnabled = async (id: string, enabled: boolean) => {
    const target = tasks.find((task) => task.id === id);
    if (!target || target.completed) return;
    const updated = { ...target, enabled };
    const next = tasks.map((task) => task.id === id ? updated : task);
    setTasks(next);
    saveTasks(next);
    if (nddSandbox) return;
    if (enabled) {
      await scheduleTaskNotifications(updated);
      toast({ title: "Reminder enabled" });
    } else {
      await cancelTaskNotifications(target);
      toast({ title: "Reminder paused" });
    }
  };

  const deleteTask = async (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      if (!nddSandbox) await cancelTaskNotifications(task);
      if (!nddSandbox && task.imageIds?.length) reminderImages.removeMany(task.imageIds);
    }
    const next = tasks.filter((t) => t.id !== id);
    setTasks(next);
    saveTasks(next);
    haptics.warning();
    toast({ title: "Reminder deleted" });
  };

  const toggleImportant = (id: string) => {
    haptics.light();
    const next = tasks.map((t) => (t.id === id ? { ...t, important: !t.important } : t));
    setTasks(next);
    saveTasks(next);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? tasks.filter((t) =>
          plainText(t.memo || t.title || "").toLowerCase().includes(q) ||
          (t.category || "").toLowerCase().includes(q) ||
          (t.location?.label || "").toLowerCase().includes(q)
        )
      : tasks;
  }, [tasks, search]);

  const groups = useMemo(() => {
    const byBucket = (bucket: ReturnType<typeof getReminderBucket>) => filtered.filter((task) => getReminderBucket(task) === bucket);
    return {
      today: sortByDue(byBucket("today")),
      upcoming: sortByDue(byBucket("upcoming")),
      missed: sortByDue(byBucket("missed")),
      paused: sortByDue(byBucket("disabled")),
      unscheduled: sortNewest(byBucket("nodate")),
      completed: sortNewest(byBucket("completed")),
    };
  }, [filtered]);

  const renderCard = (task: Task) => {
    const thumbId = task.imageIds?.[0];
    const thumb = thumbId ? thumbCache[thumbId] : undefined;
    const stripe = colorValue(task.color);
    const checklistTotal = task.checklist?.length || 0;
    const checklistDone = task.checklist?.filter((c) => c.done).length || 0;
    const intensity = task.alertLevel || "light";
    const IntensityIcon = intensity === "strong" ? AlarmClock : intensity === "medium" ? BellRing : Bell;
    const intensityLabel = intensity.charAt(0).toUpperCase() + intensity.slice(1);

    return (
      <SwipeRow key={task.id} onSwipeLeft={() => setDeleteId(task.id)} onSwipeRight={task.completed ? undefined : () => toggleTask(task.id)}>
      <Card
        data-testid={nddSandbox ? "ndd-task-card" : undefined}
        className="glass p-0 overflow-hidden cursor-pointer border-border/40 hover:border-primary/40 transition-colors"
        onClick={() => !task.completed && openEditFor(task)}
      >
        <div className="flex items-stretch">
          <div className="w-1" style={{ background: stripe }} />
          <div className="flex-1 p-3">
            <div className="flex items-start gap-3">
              <div onClick={(e) => e.stopPropagation()} className="pt-0.5">
                <Checkbox
                  checked={task.completed}
                  onCheckedChange={() => toggleTask(task.id)}
                  className="border-primary data-[state=checked]:bg-primary"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2">
                  <RichText
                    text={task.memo || task.title}
                    className={`font-medium flex-1 min-w-0 ${task.completed ? "line-through opacity-60" : "text-foreground"}`}
                  />

                  {thumb && (
                    <img src={thumb} alt="" className="w-12 h-12 rounded-md object-cover shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
                  {task.dueTime && (
                    <span className="flex items-center gap-1">
                      <Bell className="w-3 h-3 text-primary" />
                      {task.dueDate} · {formatTime(task.dueTime)}
                    </span>
                  )}
                  {repeatLabel(task) && (
                    <span className="flex items-center gap-1 text-secondary">
                      <RepeatIcon className="w-3 h-3" /> {repeatLabel(task)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-sm border border-primary/30 bg-primary/5 px-1.5 py-0.5 text-[10px] text-primary">
                    <IntensityIcon className="h-3 w-3" /> {intensityLabel}
                  </span>
                  {task.location && (
                    <span className="flex items-center gap-1 text-primary">
                      <MapPin className="w-3 h-3" />
                      {task.location.trigger === "arrive" ? "Arrive" : "Leave"} · {task.location.label || "place"}
                    </span>
                  )}
                  {task.category && (
                    <span className="px-1.5 py-0.5 rounded-full bg-muted/60 text-[10px]">{task.category}</span>
                  )}
                  {checklistTotal > 0 && (
                    <span className="flex items-center gap-1">
                      <ListChecks className="w-3 h-3" /> {checklistDone}/{checklistTotal}
                    </span>
                  )}
                  {(task.imageIds?.length || 0) > 1 && (
                    <span className="flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" /> {task.imageIds!.length}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
                <div className="flex flex-col items-center gap-0.5 px-1 py-1" onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={task.enabled !== false}
                    onCheckedChange={(enabled) => void toggleReminderEnabled(task.id, enabled)}
                    disabled={task.completed}
                    aria-label={task.enabled === false ? "Enable reminder" : "Pause reminder"}
                    className="scale-90"
                  />
                  <span className="text-[9px] text-muted-foreground">{task.enabled === false ? "Paused" : "On"}</span>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => toggleImportant(task.id)}
                  className={task.important ? "text-primary" : "text-muted-foreground/70"}
                  aria-label="Toggle important"
                >
                  <Star className={`w-4 h-4 ${task.important ? "fill-primary" : ""}`} />
                </Button>
                {task.completed && (
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => toggleTask(task.id)}
                    className="text-muted-foreground"
                    aria-label="Restore"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setDeleteId(task.id)}
                  className="text-muted-foreground hover:text-destructive"
                  aria-label="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Card>
      </SwipeRow>
    );
  };

  const Empty = ({ text }: { text: string }) => (
    <Card className="glass p-8 text-center border-border/30">
      <p className="text-sm text-muted-foreground">{text}</p>
    </Card>
  );

  const Section = ({ label, items, empty }: { label: string; items: Task[]; empty: string }) =>
    items.length === 0 ? <Empty text={empty} /> : (
      <div>
        {label && (
          <h2 className="text-xs font-semibold uppercase tracking-wider mb-2 text-muted-foreground">
            {label} <span className="opacity-60">· {items.length}</span>
          </h2>
        )}
        <div className="space-y-2">{items.map(renderCard)}</div>
      </div>
    );

  return (
    <div className="container mx-auto px-4 py-6 md:pt-24 pb-28 md:pb-8">
      <div className="max-w-2xl mx-auto animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-foreground">Reminders</h1>
          <Button onClick={openNewEditor} size="sm" className="gap-1">
            <Plus className="w-4 h-4" /> New
          </Button>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            aria-label="Search reminders"
            placeholder="Search reminders…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-background/50 border-border/40"
          />
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-4 h-auto gap-1">
            <TabsTrigger value="today" className="px-1.5 py-2 text-xs sm:text-sm">Today {shouldShowReminderCount(groups.today.length) && <span className="ml-1 text-[10px] opacity-70">{groups.today.length}</span>}</TabsTrigger>
            <TabsTrigger value="upcoming" className="px-1.5 py-2 text-xs sm:text-sm">Upcoming {shouldShowReminderCount(groups.upcoming.length) && <span className="ml-1 text-[10px] opacity-70">{groups.upcoming.length}</span>}</TabsTrigger>
            <TabsTrigger value="attention" className="px-1.5 py-2 text-xs sm:text-sm">Attention {shouldShowReminderCount(groups.missed.length + groups.paused.length + groups.unscheduled.length) && <span className="ml-1 text-[10px] opacity-70">{groups.missed.length + groups.paused.length + groups.unscheduled.length}</span>}</TabsTrigger>
            <TabsTrigger value="done" className="px-1.5 py-2 text-xs sm:text-sm">Done {shouldShowReminderCount(groups.completed.length) && <span className="ml-1 text-[10px] opacity-70">{groups.completed.length}</span>}</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="mt-4"><Section label="" items={groups.today} empty="No reminders for today." /></TabsContent>
          <TabsContent value="upcoming" className="mt-4"><Section label="" items={groups.upcoming} empty="Nothing scheduled ahead." /></TabsContent>
          <TabsContent value="attention" className="mt-4">
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter attention reminders">
              {([
                { value: "all", label: "All", count: groups.missed.length + groups.paused.length + groups.unscheduled.length },
                { value: "missed", label: "Missed", count: groups.missed.length },
                { value: "paused", label: "Paused", count: groups.paused.length },
                { value: "unscheduled", label: "Unscheduled", count: groups.unscheduled.length },
              ] as const).map((filter) => (
                <Button
                  key={filter.value}
                  type="button"
                  size="sm"
                  variant={attentionFilter === filter.value ? "default" : "outline"}
                  aria-pressed={attentionFilter === filter.value}
                  onClick={() => setAttentionFilter(filter.value)}
                  className="gap-1.5"
                >
                  {filter.label}
                  {shouldShowReminderCount(filter.count) && <span className="text-[10px] opacity-75">{filter.count}</span>}
                </Button>
              ))}
            </div>
            {attentionFilter === "all" ? (
              groups.missed.length + groups.paused.length + groups.unscheduled.length === 0 ? (
                <Empty text="Nothing needs attention right now." />
              ) : (
                <div className="space-y-5">
                  {groups.missed.length > 0 && <Section label="Missed" items={groups.missed} empty="" />}
                  {groups.paused.length > 0 && <Section label="Paused" items={groups.paused} empty="" />}
                  {groups.unscheduled.length > 0 && <Section label="Unscheduled" items={groups.unscheduled} empty="" />}
                </div>
              )
            ) : attentionFilter === "missed" ? (
              <Section label="" items={groups.missed} empty="No missed reminders." />
            ) : attentionFilter === "paused" ? (
              <Section label="" items={groups.paused} empty="No paused reminders." />
            ) : (
              <Section label="" items={groups.unscheduled} empty="No reminders without a date." />
            )}
          </TabsContent>
          <TabsContent value="done" className="mt-4"><Section label="" items={groups.completed} empty="Completed reminders will appear here." /></TabsContent>
        </Tabs>
      </div>

      <DeleteConfirmation open={deleteId !== null} onOpenChange={(open) => { if (!open) setDeleteId(null); }} onConfirm={async () => { if (deleteId) await deleteTask(deleteId); setDeleteId(null); }} />
      {editorOpen && (
        <ReminderEditor
          initialTitle={initialTitle}
          initialTask={editingTask}
          onCancel={() => { setEditorOpen(false); setEditingTask(null); }}
          onSave={handleSaveReminder}
          learnCorrectionsEnabled={!nddSandbox}
        />
      )}
    </div>
  );
};

export default Tasks;
