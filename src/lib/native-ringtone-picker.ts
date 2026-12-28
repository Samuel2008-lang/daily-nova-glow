import { registerPlugin } from "@capacitor/core";

interface RingtonePickerResult {
  uri: string | null;
}

interface DailyNovaRingtonePickerPlugin {
  pick(options?: { title?: string }): Promise<RingtonePickerResult>;
  pickAudioFile(): Promise<RingtonePickerResult>;
  preview(options: { uri: string }): Promise<void>;
  stopPreview(): Promise<void>;
}

export const DailyNovaRingtonePicker = registerPlugin<DailyNovaRingtonePickerPlugin>(
  "DailyNovaRingtonePicker",
);
