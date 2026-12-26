export const SPEECH_DISCLOSURE_KEY = "dailynova_speech_processing_disclosure_v1";

export const SPEECH_DISCLOSURE_MESSAGE =
  "Before voice input: your device or browser's speech-recognition provider may process audio outside this device, depending on its service and settings, and may require internet access. Daily Nova does not operate that provider or control its audio retention. Daily Nova's own text formatting and personal corrections run locally. Continue to the microphone permission request?";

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
