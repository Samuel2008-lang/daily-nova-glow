import { useEffect, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Check, Music2, Play, Smartphone, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ReminderSound } from "@/lib/storage";
import { DailyNovaRingtonePicker } from "@/lib/native-ringtone-picker";
import { playSound, stopSound } from "@/lib/alarm-audio";
import { useToast } from "@/hooks/use-toast";

interface AlarmSoundPickerProps {
  value?: ReminderSound;
  onChange?: (value: ReminderSound) => void;
  compact?: boolean;
}

const SOUND_OPTIONS: Array<{ value: ReminderSound; label: string; description: string }> = [
  { value: "gentle", label: "Gentle", description: "A soft Daily Nova tone" },
  { value: "classic", label: "Classic", description: "A clear, traditional alert" },
  { value: "system_notification", label: "Notification", description: "Your phone's notification tone" },
  { value: "system_ringtone", label: "Ringtone", description: "Your phone's ringtone" },
  { value: "system_alarm", label: "Alarm", description: "Your phone's alarm tone" },
];

export const AlarmSoundPicker = ({ value = "gentle", onChange, compact = false }: AlarmSoundPickerProps) => {
  const [choosing, setChoosing] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const previewStopRef = useRef<(() => void) | null>(null);
  const previewTimerRef = useRef<number | null>(null);
  const { toast } = useToast();
  const isAndroid = Capacitor.getPlatform() === "android";
  const hasCustomSound = value.startsWith("custom:");
  const selectedOption = SOUND_OPTIONS.find((option) => option.value === value);
  const selectedLabel = hasCustomSound ? "Custom phone sound" : selectedOption?.label || "Gentle";

  const stopPreview = () => {
    if (previewTimerRef.current !== null) window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = null;
    previewStopRef.current?.();
    previewStopRef.current = null;
    stopSound();
    if (hasCustomSound && isAndroid) void DailyNovaRingtonePicker.stopPreview().catch(() => undefined);
    setPreviewing(false);
  };

  useEffect(() => () => {
    if (previewTimerRef.current !== null) window.clearTimeout(previewTimerRef.current);
    previewStopRef.current?.();
    stopSound();
    if (hasCustomSound && isAndroid) void DailyNovaRingtonePicker.stopPreview().catch(() => undefined);
  }, [hasCustomSound, isAndroid]);

  const previewSelected = async () => {
    if (previewing) {
      stopPreview();
      return;
    }
    try {
      if (hasCustomSound && isAndroid) {
        const uri = decodeURIComponent(value.slice("custom:".length));
        await DailyNovaRingtonePicker.preview({ uri });
      } else {
        previewStopRef.current = playSound(value);
      }
      setPreviewing(true);
      previewTimerRef.current = window.setTimeout(stopPreview, 2800);
    } catch (error) {
      const message = error instanceof Error ? error.message : "The selected sound could not be previewed.";
      toast({ title: "Preview unavailable", description: message, variant: "destructive" });
    }
  };

  const choosePhoneSound = async () => {
    if (!isAndroid || choosing) return;
    stopPreview();
    setChoosing(true);
    try {
      const result = await DailyNovaRingtonePicker.pick({ title: "Choose a reminder sound" });
      if (result.uri) {
        onChange?.(("custom:" + encodeURIComponent(result.uri)) as ReminderSound);
        toast({ title: "Reminder sound selected", description: "Your chosen phone sound is saved for this reminder." });
      } else {
        onChange?.("system_notification");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The phone sound picker could not be opened.";
      if (!message.toLowerCase().includes("cancel")) {
        toast({ title: "Sound selection unavailable", description: message, variant: "destructive" });
      }
    } finally {
      setChoosing(false);
    }
  };

  const chooseMusicFile = async () => {
    if (!isAndroid || choosing) return;
    stopPreview();
    setChoosing(true);
    try {
      const result = await DailyNovaRingtonePicker.pickAudioFile();
      if (result.uri) {
        onChange?.(("custom:" + encodeURIComponent(result.uri)) as ReminderSound);
        toast({ title: "Music selected", description: "The selected audio file will be used for this reminder." });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The music library could not be opened.";
      if (!message.toLowerCase().includes("cancel")) {
        toast({ title: "Music selection unavailable", description: message, variant: "destructive" });
      }
    } finally {
      setChoosing(false);
    }
  };

  return (
    <section className="w-full space-y-3" aria-label="Reminder sound selection">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="rounded-lg bg-primary/10 p-2 text-primary"><Volume2 className="h-4 w-4" /></div>
          <div className="min-w-0">
            <p className={compact ? "text-xs font-semibold" : "text-sm font-semibold"}>Reminder sound</p>
            <p className="truncate text-xs text-muted-foreground">{selectedLabel}</p>
          </div>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => void previewSelected()} disabled={choosing} className="shrink-0">
          {previewing ? <Square className="mr-1.5 h-3.5 w-3.5 fill-current" /> : <Play className="mr-1.5 h-3.5 w-3.5" />}
          {previewing ? "Stop" : "Preview"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SOUND_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                stopPreview();
                onChange?.(option.value);
              }}
              className={"flex min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition-colors " +
                (selected ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border/60 bg-background/50 hover:border-primary/50")}
            >
              <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-lg " +
                (selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {option.value.startsWith("system_") ? <Smartphone className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{option.label}</span>
                <span className="block text-xs text-muted-foreground">{option.description}</span>
              </span>
              {selected && <Check className="h-4 w-4 shrink-0 text-primary" />}
            </button>
          );
        })}
      </div>

      {hasCustomSound && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-primary">
          <Music2 className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">A custom audio file or phone tone is selected.</span>
          <Check className="h-4 w-4 shrink-0" />
        </div>
      )}

      {isAndroid && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button type="button" variant="outline" onClick={() => void choosePhoneSound()} disabled={choosing} className="justify-center">
            <Smartphone className="mr-2 h-4 w-4" />
            {choosing ? "Opening picker…" : "Choose phone sound"}
          </Button>
          <Button type="button" variant="outline" onClick={() => void chooseMusicFile()} disabled={choosing} className="justify-center">
            <Music2 className="mr-2 h-4 w-4" />
            Browse music
          </Button>
        </div>
      )}
    </section>
  );
};
