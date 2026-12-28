export const SPEECH_DISCLOSURE_KEY = "dailynova_speech_processing_disclosure_v1";

export const SPEECH_DISCLOSURE_MESSAGE =
  "Your device's speech service turns your voice into text. Audio may be processed by that service; Daily Nova does not control how it handles audio. Continue?";

type ConsentStorage = Pick<Storage, "getItem" | "setItem">;

/** Ask before the platform permission prompt; remember only an explicit acceptance locally. */
export function requestSpeechProcessingDisclosure(
  storage: ConsentStorage | null,
  confirmDisclosure: () => boolean,
): boolean {
  try {
    if (storage?.getItem(SPEECH_DISCLOSURE_KEY) === "accepted") return true;
  } catch {
    // If storage is unavailable, ask again next time rather than assuming consent.
  }

  try {
    if (!confirmDisclosure()) return false;
  } catch {
    return false;
  }

  try {
    storage?.setItem(SPEECH_DISCLOSURE_KEY, "accepted");
  } catch {
    // The user has explicitly accepted this session; do not block voice input.
  }
  return true;
}

/** Use the device/browser locale rather than hard-coding one country's English. */
export function getSpeechRecognitionLanguage(locale?: string): string {
  if (!locale?.trim()) return "en-US";
  try {
    return Intl.getCanonicalLocales(locale.trim())[0] || "en-US";
  } catch {
    return "en-US";
  }
}
