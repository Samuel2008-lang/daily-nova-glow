import { Volume2 } from "lucide-react";
import type { ReminderSound } from "@/lib/storage";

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

/**
 * Selects one of the sound sources currently supported by the reminder
 * notification channels. Android channel sound changes are applied when the
 * channel is created; existing channels may retain their previous OS setting.
 */
export const AlarmSoundPicker = ({
  value = "gentle",
  onChange,
  compact,
}: AlarmSoundPickerProps) => (
  <label className={`flex w-full items-center gap-2 ${compact ? "text-xs" : "text-sm"}`}>
    <Volume2 className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
    <span className="sr-only">Reminder sound</span>
    <select
      aria-label="Reminder sound"
      value={value}
      onChange={(event) => onChange?.(event.target.value as ReminderSound)}
      className="min-w-0 flex-1 rounded-md border border-input bg-background px-2 py-1.5 text-foreground"
    >
      {SOUND_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  </label>
);
