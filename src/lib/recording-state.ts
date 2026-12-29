// Global recording flag — used to suppress interstitial ads while the
// user is actively recording voice. Lightweight pub/sub via window events.

let isRecording = false;

export const recordingState = {
  set(v: boolean) {
    isRecording = v;
    try {
      window.dispatchEvent(new CustomEvent("dn-recording-change", { detail: v }));
    } catch {
      // The recording flag remains updated even when window events are unavailable.
    }
  },
  isActive() {
    return isRecording;
  },
};
