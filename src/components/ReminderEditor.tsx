import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { ArrowLeft, Star, Camera, ListChecks, Clock, Repeat as RepeatIcon, AlarmClock, Volume2, Mic, Tag, Plus, Trash2, Bell, BellRing, Play, Square, ChevronDown, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AmPmTimePicker } from "@/components/AmPmTimePicker";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import type { AlertLevel, ChecklistItem, DurationType, ReminderSound, RepeatUnit, Task, TaskLocation } from "@/lib/storage";
import { isValidFutureReminder, EARLY_REMINDER_OPTIONS, SNOOZE_OPTIONS } from "@/lib/reminder-status";
import { playSound, stopSound } from "@/lib/alarm-audio";
import { haptics } from "@/lib/haptics";
import { REMINDER_CATEGORIES, REMINDER_COLORS } from "@/lib/reminder-constants";
import { reminderImages } from "@/lib/reminder-images";
import ImageStrip from "@/components/reminders/ImageStrip";
import ImagePickerSheet from "@/components/reminders/ImagePickerSheet";
import LocationPanel from "@/components/reminders/LocationPanel";
import VisualMemoEditor from "@/components/reminders/VisualMemoEditor";
import { plainText } from "@/lib/rich-text";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useToast } from "@/hooks/use-toast";
import { ensureTagExists } from "@/lib/tags";
import { buildSpeechInsertion } from "@/lib/speech-insertion";
import { AlarmSoundPicker } from "@/components/AlarmSoundPicker";
import { DailyNovaRingtonePicker } from "@/lib/native-ringtone-picker";

const REPEAT_UNITS: { value: RepeatUnit; label: string }[] = [
  { value: "none", label: "Don't repeat" },
  { value: "minute", label: "Every minute" },
  { value: "hour", label: "Every hour" },
  { value: "day", label: "Every day" },
  { value: "week", label: "Every week" },
  { value: "month", label: "Every month" },
  { value: "year", label: "Every year" },
];

const ALERT_LEVELS: { value: AlertLevel; label: string; desc: string }[] = [
  { value: "light", label: "Light", desc: "A standard notification with a short sound." },
  { value: "medium", label: "Medium", desc: "A noticeable notification with Snooze and Complete actions." },
  { value: "strong", label: "Strong", desc: "Full-screen alarm that sounds until dismissed." },
];



const pad = (n: number) => String(n).padStart(2, "0");
const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export interface ReminderEditorPayload {
  title: string;
  memo?: string;
  important: boolean;
  color?: string;
  category?: string;
  checklist?: ChecklistItem[];
  imageIds: string[];
  location?: TaskLocation;
  dueDate?: string;
  dueTime?: string;
  repeat: { unit: RepeatUnit; every: number };
  duration: { type: DurationType; count?: number; until?: string };
  alertLevel: AlertLevel;
  notificationSound: ReminderSound;
  snoozeMinutes: number;
  reminderBefore?: number;
  vibrationEnabled?: boolean;
}

interface Props {
  initialTitle?: string;
  initialTask?: Task | null;
  onCancel: () => void;
  onSave: (data: ReminderEditorPayload) => void | Promise<void>;
  learnCorrectionsEnabled?: boolean;
}

const ReminderEditor = ({ initialTitle = "", initialTask = null, onCancel, onSave, learnCorrectionsEnabled = true }: Props) => {
  const isEdit = !!initialTask;
  const { toast } = useToast();
  const now = new Date();
  const defaultSchedule = new Date(now.getTime() + 60 * 60 * 1000);

  const [memo, setMemo] = useState(initialTask?.memo || initialTask?.title || initialTitle);
  const [important, setImportant] = useState(!!initialTask?.important);
  const [color, setColor] = useState<string>(initialTask?.color || REMINDER_COLORS[0].id);
  const [category, setCategory] = useState<string>(initialTask?.category || "");
  const [checklist, setChecklist] = useState<ChecklistItem[]>(initialTask?.checklist || []);
  const [showChecklist, setShowChecklist] = useState((initialTask?.checklist?.length || 0) > 0);
  const [imageIds, setImageIds] = useState<string[]>(initialTask?.imageIds || []);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [location, setLocation] = useState<TaskLocation | undefined>(initialTask?.location);

  const [date, setDate] = useState(initialTask?.dueDate || toDateStr(defaultSchedule));
  const [hour, setHour] = useState(
    initialTask?.dueTime ? String(parseInt(initialTask.dueTime.split(":")[0], 10)) : String(defaultSchedule.getHours())
  );
  const [minute, setMinute] = useState(
    initialTask?.dueTime ? String(parseInt(initialTask.dueTime.split(":")[1], 10)) : String(defaultSchedule.getMinutes())
  );

  const [repeatUnit, setRepeatUnit] = useState<RepeatUnit>(initialTask?.repeat?.unit || "none");
  const [repeatEvery, setRepeatEvery] = useState(initialTask?.repeat?.every || 1);

  const [durationType, setDurationType] = useState<DurationType>(initialTask?.duration?.type || "forever");
  const [durationCount, setDurationCount] = useState(initialTask?.duration?.count || 5);
  const [durationUntil, setDurationUntil] = useState(
    initialTask?.duration?.until || toDateStr(new Date(Date.now() + 7 * 86400000))
  );

  const [alertLevel, setAlertLevel] = useState<AlertLevel>(initialTask?.alertLevel || "light");
  const [notificationSound, setNotificationSound] = useState<ReminderSound>(initialTask?.notificationSound || "system_notification");
  const [snoozeMinutes, setSnoozeMinutes] = useState(initialTask?.snoozeMinutes || 10);
  const [reminderBefore, setReminderBefore] = useState(initialTask?.reminderBefore || 0);
  const [vibrationEnabled, setVibrationEnabled] = useState(initialTask?.vibrationEnabled !== false);
  const [showAdditionalSettings, setShowAdditionalSettings] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const previewStopRef = useRef<(() => void) | null>(null);
  const previewTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    previewStopRef.current?.();
    stopSound();
  }, []);

  const categoryInputRef = useRef<HTMLInputElement>(null);
  const speechTargetRef = useRef<"memo" | "category">("memo");
  const capturedSpeechTargetRef = useRef<"memo" | "category" | null>(null);
  const memoSelectionRef = useRef({ start: memo.length, end: memo.length });
  const activeSpeechTarget = () => capturedSpeechTargetRef.current ?? speechTargetRef.current;
  const getSpeechTarget = () => activeSpeechTarget() === "category" ? category : memo;
  const getSpeechRange = () => {
    const length = getSpeechTarget().length;
    if (activeSpeechTarget() === "memo") return memoSelectionRef.current;
    const input = categoryInputRef.current;
    return { start: input?.selectionStart ?? length, end: input?.selectionEnd ?? length };
  };
  const applyTaskSpeech = (transcript: string, range: { start: number; end: number }, initialText: string) => {
    const insertion = buildSpeechInsertion(initialText, transcript, range);
    if (activeSpeechTarget() === "category") {
      setCategory(insertion.value);
    } else {
      setMemo(insertion.value);
      memoSelectionRef.current = { start: insertion.insertedEnd, end: insertion.insertedEnd };
    }
  };
  const { isListening, isProcessing, isSupported, startListening, stopListening, learnCorrections } = useSpeechRecognition({
    onResult: (t) => setMemo((prev) => (prev ? prev + " " + t : t)),
    getCurrentText: getSpeechTarget,
    getInsertionRange: getSpeechRange,
    onResultAtRange: applyTaskSpeech,
    onInterimResult: applyTaskSpeech,
  });
  const startTaskSpeech = () => {
    capturedSpeechTargetRef.current = speechTargetRef.current;
    void startListening(false, "task");
  };

  type ReminderPreset = "1h" | "07" | "12" | "18" | "22";

  const applyPreset = (preset: ReminderPreset) => {
    haptics.light();
    const d = new Date();
    if (preset === "1h") d.setTime(d.getTime() + 60 * 60 * 1000);
    else if (preset === "07") d.setHours(7, 0, 0, 0);
    else if (preset === "12") d.setHours(12, 0, 0, 0);
    else if (preset === "18") d.setHours(18, 0, 0, 0);
    else if (preset === "22") d.setHours(22, 0, 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    setDate(toDateStr(d));
    setHour(String(d.getHours()));
    setMinute(String(d.getMinutes()));
  };

  const addChecklistItem = () => {
    setChecklist((c) => [...c, { id: `c_${Date.now()}`, text: "", done: false }]);
    setShowChecklist(true);
  };

  const stopPreview = () => {
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = null;
    previewStopRef.current?.();
    previewStopRef.current = null;
    setIsPreviewing(false);
  };

  const previewSound = async () => {
    stopPreview();
    if (notificationSound.startsWith("custom:") && Capacitor.getPlatform() === "android") {
      const stop = () => { void DailyNovaRingtonePicker.stopPreview(); };
      previewStopRef.current = stop;
      try {
        const uri = decodeURIComponent(notificationSound.slice("custom:".length));
        await DailyNovaRingtonePicker.preview({ uri });
        if (previewStopRef.current !== stop) return;
        setIsPreviewing(true);
        previewTimerRef.current = window.setTimeout(() => {
          if (previewStopRef.current === stop) stopPreview();
        }, 1800);
      } catch (error) {
        previewStopRef.current = null;
        const message = error instanceof Error ? error.message : "The selected sound could not be previewed.";
        toast({ title: "Sound preview unavailable", description: message, variant: "destructive" });
      }
      return;
    }
    const stop = playSound(notificationSound);
    previewStopRef.current = stop;
    setIsPreviewing(true);
    previewTimerRef.current = window.setTimeout(() => {
      if (previewStopRef.current === stop) stopPreview();
    }, 1800);
  };

  const handleSave = async () => {
    if (!memo.trim()) return;
    if (learnCorrectionsEnabled) void learnCorrections(memo);
    const title = plainText(memo.trim()).split("\n")[0].trim();
    const dueTime = `${pad(parseInt(hour, 10))}:${pad(parseInt(minute, 10))}`;
    if (!isValidFutureReminder(title, date, dueTime)) {
      toast({ title: "Add a title and choose a future date and time.", variant: "destructive" });
      return;
    }
    haptics.success();
    if (category.trim()) ensureTagExists(category);
    const payload: ReminderEditorPayload = {
      title: title.slice(0, 200),
      memo: memo.trim(),
      important,
      color,
      category: category || undefined,
      checklist: checklist.filter((c) => c.text.trim()),
      imageIds,
      location,
      dueDate: date,
      dueTime,
      repeat: { unit: repeatUnit, every: Math.max(1, repeatEvery) },
      duration:
        durationType === "count"
          ? { type: "count", count: Math.max(1, durationCount) }
          : durationType === "until"
          ? { type: "until", until: durationUntil }
          : { type: "forever" },
      alertLevel,
      notificationSound,
      snoozeMinutes: Math.max(1, snoozeMinutes),
      reminderBefore: reminderBefore || undefined,
      vibrationEnabled,
    };
    await onSave(payload);
    // clean up removed images on edit
    if (isEdit) {
      const removed = (initialTask?.imageIds || []).filter((id) => !imageIds.includes(id));
      reminderImages.removeMany(removed);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-background flex flex-col animate-fade-in">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-3 py-3 border-b border-border/40 bg-background/95 backdrop-blur">
        <Button size="icon" variant="ghost" onClick={onCancel} aria-label="Back">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <h1 className="text-base font-semibold">{isEdit ? "Edit reminder" : "New reminder"}</h1>
        <Button
          size="icon"
          variant="ghost"
          onClick={() => { haptics.light(); setImportant((v) => !v); }}
          aria-label="Mark important"
          className={important ? "text-primary" : "text-muted-foreground"}
        >
          <Star className={`w-5 h-5 ${important ? "fill-primary" : ""}`} />
        </Button>
      </header>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto pb-28">
        <div className="px-4 py-5 space-y-6 max-w-xl mx-auto">
          {/* Memo */}
          <section>
            <div className="relative">
              <VisualMemoEditor
                autoFocus
                value={memo}
                onChange={setMemo}
                onFocus={() => { speechTargetRef.current = "memo"; }}
                onSelectionRangeChange={(range) => { if (!isListening) memoSelectionRef.current = range; }}
                placeholder="What do you want to remember?"
              />
              {isSupported && (
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={isProcessing}
                  onClick={() => (isListening ? stopListening() : startTaskSpeech())}
                  className={`absolute top-2 right-2 ${isListening ? "text-primary animate-pulse" : "text-muted-foreground"}`}
                  aria-label={isListening ? "Stop voice recording" : isProcessing ? "Processing voice input" : "Start voice"} title={isListening ? "Stop recording" : isProcessing ? "Processing speech" : "Start voice input"}
                >
                  {isProcessing ? <LoaderCircle className="w-4 h-4 animate-spin" /> : isListening ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
                </Button>
              )}
            </div>
            {isListening && <div role="status" aria-live="polite" className="mt-2 flex items-center gap-2 text-xs text-primary"><span className="h-2 w-2 animate-pulse rounded-full bg-primary" />Recording — tap Stop to finish</div>}
            {isProcessing && <div role="status" aria-live="polite" className="mt-2 flex items-center gap-2 text-xs text-primary"><LoaderCircle className="h-4 w-4 animate-spin" />Processing speech…</div>}

            {/* Attachments row */}
            <div className="flex items-center gap-2 mt-3">
              <Button variant="outline" size="sm" className="gap-2" onClick={() => setPickerOpen(true)}>
                <Camera className="w-4 h-4" /> Photo
              </Button>
              <Button variant="outline" size="sm" className="gap-2" onClick={() => { setShowChecklist(true); if (!checklist.length) addChecklistItem(); }}>
                <ListChecks className="w-4 h-4" /> Checklist
              </Button>
            </div>

            {(imageIds.length > 0) && (
              <div className="mt-3">
                <ImageStrip
                  ids={imageIds}
                  onRemove={(id) => setImageIds((ids) => ids.filter((x) => x !== id))}
                  onAdd={() => setPickerOpen(true)}
                />
              </div>
            )}
          </section>

          {/* Checklist */}
          <Collapsible open={showChecklist}>
            <CollapsibleContent>
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm text-muted-foreground">Checklist</Label>
                  <Button size="sm" variant="ghost" onClick={addChecklistItem} className="gap-1 h-7">
                    <Plus className="w-3 h-3" /> Add
                  </Button>
                </div>
                <div className="space-y-2">
                  {checklist.map((item, idx) => (
                    <div key={item.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={item.done}
                        onCheckedChange={(v) =>
                          setChecklist((cs) => cs.map((c) => (c.id === item.id ? { ...c, done: !!v } : c)))
                        }
                      />
                      <Input
                        value={item.text}
                        placeholder={`Item ${idx + 1}`}
                        onChange={(e) =>
                          setChecklist((cs) => cs.map((c) => (c.id === item.id ? { ...c, text: e.target.value } : c)))
                        }
                        className="bg-background border-border/40 flex-1 h-9"
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => setChecklist((cs) => cs.filter((c) => c.id !== item.id))}
                        aria-label="Remove"
                      >
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            </CollapsibleContent>
          </Collapsible>

          {/* Color */}
          <section>
            <Label className="text-sm text-muted-foreground mb-2 block">Color</Label>
            <div className="flex gap-2">
              {REMINDER_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { haptics.light(); setColor(c.id); }}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${color === c.id ? "border-foreground scale-110" : "border-transparent"}`}
                  style={{ background: c.value }}
                  aria-label={c.label}
                />
              ))}
            </div>
          </section>

          {/* Category */}
          <section>
            <div className="flex items-center gap-2 text-sm font-medium mb-2">
              <Tag className="w-4 h-4 text-muted-foreground" />
              <span>Category</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {REMINDER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(category === cat ? "" : cat)}
                  className={`px-3 py-1.5 rounded-full text-xs border transition-colors ${
                    category === cat
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border/60 text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <Input
              ref={categoryInputRef}
              onFocus={() => { speechTargetRef.current = "category"; }}
              aria-label="Task tag"
              placeholder="Or enter a custom tag…"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-3 bg-background/50"
            />
          </section>

          {/* Time */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span>Reminder time</span>
              <span className="text-xs text-muted-foreground">Required</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { k: "1h", label: "In 1 hour" },
                { k: "07", label: "07:00" },
                { k: "12", label: "12:00" },
                { k: "18", label: "18:00" },
                { k: "22", label: "22:00" },
              ].map((p) => (
                <Button key={p.k} size="sm" variant="outline" className="text-xs h-8" onClick={() => applyPreset(p.k as ReminderPreset)}>
                  {p.label}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs text-muted-foreground">Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-background border-border/40 text-sm" />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Time</Label>
                <AmPmTimePicker hour={hour} minute={minute} onTimeChange={(h, m) => { setHour(h); setMinute(m); }} />
              </div>
            </div>
          </section>

          {/* Place (offline geofence) */}
          <LocationPanel value={location} onChange={setLocation} />



          {/* Alert style */}
          <section>
            <div className="flex items-center gap-2 text-sm font-medium mb-2">
              <AlarmClock className="w-4 h-4 text-muted-foreground" /> Alert style
            </div>
            <RadioGroup value={alertLevel} onValueChange={(v) => setAlertLevel(v as AlertLevel)} className="grid gap-2 sm:grid-cols-3">
              {ALERT_LEVELS.map((a) => (
                <label key={a.value} className={`flex min-h-28 cursor-pointer flex-col gap-2 rounded-md border p-3 transition-colors ${alertLevel === a.value ? "border-primary bg-primary/5" : "border-border/40"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium">
                      {a.value === "strong" ? <AlarmClock className="h-4 w-4 text-primary" /> : a.value === "medium" ? <BellRing className="h-4 w-4 text-primary" /> : <Bell className="h-4 w-4 text-primary" />}
                      {a.label}
                    </span>
                    <RadioGroupItem value={a.value} id={`alert-${a.value}`} />
                  </div>
                  <span className="text-xs leading-relaxed text-muted-foreground">{a.desc}</span>
                </label>
              ))}
            </RadioGroup>
          </section>

          <Collapsible open={showAdditionalSettings} onOpenChange={setShowAdditionalSettings}>
            <section>
              <CollapsibleTrigger asChild>
                <Button variant="outline" className="w-full justify-between">
                  Additional settings
                  <ChevronDown className={`h-4 w-4 transition-transform ${showAdditionalSettings ? "rotate-180" : ""}`} />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-3 space-y-5 rounded-md border border-border/40 p-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-medium mb-2"><RepeatIcon className="w-4 h-4 text-muted-foreground" /> Repeat</div>
                  <div className="flex gap-2">
                    <Select value={repeatUnit} onValueChange={(v) => setRepeatUnit(v as RepeatUnit)}>
                      <SelectTrigger className="bg-background border-border/40 text-sm flex-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{REPEAT_UNITS.map((u) => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}</SelectContent>
                    </Select>
                    {repeatUnit !== "none" && <div className="flex items-center gap-1"><span className="text-xs text-muted-foreground">Every</span><Input type="number" min={1} value={repeatEvery} onChange={(e) => setRepeatEvery(parseInt(e.target.value, 10) || 1)} className="w-16 bg-background border-border/40 text-sm" /></div>}
                  </div>
                  {repeatUnit !== "none" && <div className="mt-3">
                    <div className="text-sm font-medium mb-2">Duration</div>
                    <RadioGroup value={durationType} onValueChange={(v) => setDurationType(v as DurationType)} className="space-y-2">
                      <div className="flex items-center gap-2"><RadioGroupItem value="forever" id="dur-forever" /><Label htmlFor="dur-forever" className="text-sm">Forever</Label></div>
                      <div className="flex items-center gap-2"><RadioGroupItem value="count" id="dur-count" /><Label htmlFor="dur-count" className="text-sm">Times</Label>{durationType === "count" && <Input type="number" min={1} value={durationCount} onChange={(e) => setDurationCount(parseInt(e.target.value, 10) || 1)} className="w-16 h-7 bg-background border-border/40 text-sm" />}</div>
                      <div className="flex items-center gap-2"><RadioGroupItem value="until" id="dur-until" /><Label htmlFor="dur-until" className="text-sm">Until</Label>{durationType === "until" && <Input type="date" value={durationUntil} onChange={(e) => setDurationUntil(e.target.value)} className="h-7 bg-background border-border/40 text-sm flex-1" />}</div>
                    </RadioGroup>
                  </div>}
                </div>

                <div>
                  <div className="flex items-center gap-2 text-sm font-medium mb-2"><Volume2 className="w-4 h-4 text-muted-foreground" /> Sound</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <AlarmSoundPicker
                        compact
                        value={notificationSound}
                        onChange={(sound) => { stopPreview(); setNotificationSound(sound); }}
                      />
                    </div>
                    <Button type="button" size="icon" variant="outline" onClick={isPreviewing ? stopPreview : previewSound} aria-label={isPreviewing ? "Stop sound preview" : "Play sound preview"}>
                      {isPreviewing ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div><div className="text-sm font-medium">Vibration</div><div className="text-xs text-muted-foreground">Vibrate when this reminder sounds.</div></div>
                  <Switch checked={vibrationEnabled} onCheckedChange={setVibrationEnabled} aria-label="Vibration" />
                </div>

                <div>
                  <div className="text-sm font-medium mb-2">Early reminder</div>
                  <Select value={String(reminderBefore)} onValueChange={(v) => setReminderBefore(Number(v))}>
                    <SelectTrigger className="bg-background border-border/40 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{EARLY_REMINDER_OPTIONS.map((option) => <SelectItem key={option.value} value={String(option.value)}>{option.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="text-sm font-medium mb-2">Snooze duration</div>
                  <Select value={String(snoozeMinutes)} onValueChange={(v) => setSnoozeMinutes(parseInt(v, 10))}>
                    <SelectTrigger className="bg-background border-border/40 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>{SNOOZE_OPTIONS.map((minutes) => <SelectItem key={minutes} value={String(minutes)}>{minutes} minutes</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </CollapsibleContent>
            </section>
          </Collapsible>
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 z-10 bg-background/95 backdrop-blur border-t border-border/40 px-4 py-3">
        <div className="max-w-xl mx-auto flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
          <Button className="flex-1" onClick={handleSave} disabled={!memo.trim()}>Save</Button>
        </div>
      </div>

      <ImagePickerSheet
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onPicked={(imgs) => setImageIds((ids) => [...ids, ...imgs.map((i) => i.id)].slice(0, 10))}
      />
    </div>
  );
};

export default ReminderEditor;
