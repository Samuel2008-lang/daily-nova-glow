import { registerPlugin } from "@capacitor/core";

interface RingtonePickerResult {
  uri: string | null;
}

interface DailyNovaRingtonePickerPlugin {
  pick(options?: { title?: string }): Promise<RingtonePickerResult>;
}

export const DailyNovaRingtonePicker = registerPlugin<DailyNovaRingtonePickerPlugin>(
  "DailyNovaRingtonePicker",
);
