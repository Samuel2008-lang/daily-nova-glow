import { useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Volume2 } from "lucide-react";
import type { ReminderSound } from "@/lib/storage";
import { DailyNovaRingtonePicker } from "@/lib/native-ringtone-picker";
import { useToast } from "@/hooks/use-toast";

interface AlarmSoundPickerProps {
  value?: ReminderSound;
  onChange?: (value: ReminderSound) => void;
  compact?: boolean;
}

const SOUND_OPTIONS: Array<{ value: ReminderSound; label: string }> = [
  { value: "gentle", label: "Daily Nova — Gentle" },
  { value: "classic", label: "Daily Nova — Classic" },
  { value: "system_notification", label: "Phone notification tone" },
  { value: "system_ringtone", label: "Phone ringtone" },
  { value: "system_alarm", label: "Phone alarm tone" },
];

export const AlarmSoundPicker = ({
  value = "gentle",
  onChange,
  compact,
}: AlarmSoundPickerProps) => {
  const [choosing, setChoosing] = useState(false);
  const { toast } = useToast();
  const hasCustomSound = value.startsWith("custom:");

  const chooseMusicFile = async () => {
    if (Capacitor.getPlatform() !== "android" || choosing) return;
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

  const choosePhoneSound = async () => {
    if (Capacitor.getPlatform() !== "android" || choosing) return;
    setChoosing(true);
    try {
      const result = await DailyNovaRingtonePicker.pick({ title: "Choose a reminder sound" });
      if (result.uri) {
        onChange?.(("custom:" + encodeURIComponent(result.uri)) as ReminderSound);
        toast({ title: "Reminder sound selected", description: "Your phone sound will be used for this reminder." });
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

  return (
    <div className={`flex w-full items-center gap-2 ${compact ? "text-xs" : "text-sm"}`}>
      <Volume2 className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
      <label className="sr-only" htmlFor="daily-nova-reminder-sound">Reminder sound</label>
      <select
        id="daily-nova-reminder-sound"
        aria-label="Reminder sound"
        value={value}
        onChange={(event) => onChange?.(event.target.value as ReminderSound)}
        className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-foreground"
      >
        {SOUND_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
        {hasCustomSound && <option value={value}>Custom phone sound selected</option>}
      </select>
      {Capacitor.getPlatform() === "android" && (
        <>
        <button
          type="button"
          disabled={choosing}
          onClick={() => void choosePhoneSound()}
          className="shrink-0 rounded-md border border-input px-2 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
        >
          {choosing ? "Opening…" : "Choose from phone"}
        </button>
        <button
          type="button"
          disabled={choosing}
          onClick={() => void chooseMusicFile()}
          className="shrink-0 rounded-md border border-input px-2 py-1.5 text-xs font-medium text-foreground disabled:opacity-50"
        >
          Music library
        </button>
        </>
      )}
    </div>
  );
};
