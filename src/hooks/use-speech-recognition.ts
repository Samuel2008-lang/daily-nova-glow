import { useState, useCallback, useRef, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { Capacitor } from "@capacitor/core";
import { recordingState } from "@/lib/recording-state";
import { prepareSoundPlayback, playSound } from "@/lib/alarm-audio";
import { extractCorrections, getSpeechCorrections, isSafeSpeechCorrectionCandidate, recordSpeechCorrection } from "@/lib/speech-corrections";
import { processSpeechText } from "../../packages/fsie/src/index";
import { buildBrowserSpeechTranscript, buildSpeechInsertion, extractSpeechInsertion, NativeSpeechTranscriptAccumulator, selectLatestSpeechHypothesis, updateBrowserSpeechSegments, type BrowserSpeechSegment, type SpeechInsertion, type SpeechInsertionRange } from "@/lib/speech-insertion";
import { getSpeechRecognitionLanguage, requestSpeechProcessingDisclosure, SPEECH_DISCLOSURE_MESSAGE } from "@/lib/speech-consent";
import { recordSpeechRecognitionDiagnostic } from "@/lib/speech-recognition-diagnostics";
import { getSpeechRestartDelay } from "@/lib/speech-session";

async function dismissKeyboardBeforePermission(): Promise<void> {
  if (typeof document === "undefined") return;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active !== document.body) active.blur();
  // Let the Android WebView process the blur before showing a system prompt.
  await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
}

function confirmSpeechProcessingDisclosure(): boolean {
  let consentStorage: Pick<Storage, "getItem" | "setItem"> | null = null;
  try {
    if (typeof window !== "undefined") consentStorage = window.localStorage;
  } catch {
    // Ask without persistence if browser storage is blocked.
  }
  return requestSpeechProcessingDisclosure(
    consentStorage,
    () => typeof window !== "undefined" && window.confirm(SPEECH_DISCLOSURE_MESSAGE),
  );
}

export { formatVoiceText } from "@/lib/speech-format";

async function processWithFSIE(rawText: string): Promise<string> {
  const corrections = await getSpeechCorrections();
  return processSpeechText(rawText, {
    corrections: corrections.map((item) => ({
      heard: item.heard_phrase,
      replacement: item.corrected_phrase,
    })),
  }).text;
}

interface UseSpeechRecognitionProps {
  onResult: (transcript: string) => void;
  continuous?: boolean;
  autoEnhance?: boolean;
  context?: string;
  getCurrentText?: () => string;
  getInsertionRange?: () => SpeechInsertionRange;
  onResultAtRange?: (transcript: string, range: SpeechInsertionRange, initialText: string) => void;
  onInterimResult?: (transcript: string, range: SpeechInsertionRange, initialText: string) => void;
}

interface PendingSpeechCorrection { transcript: string; insertion: SpeechInsertion; }
function getCapturedRange(initialText: string, getRange?: () => SpeechInsertionRange): SpeechInsertionRange {
  const length = initialText.length;
  const range = getRange?.() ?? { start: length, end: length };
  return { start: Math.max(0, Math.min(length, range.start)), end: Math.max(0, Math.min(length, range.end)) };
}
async function learnFromSavedInsertion(pending: PendingSpeechCorrection[], finalText: string): Promise<void> {
  if (pending.length !== 1) return;
  const item = pending[0];
  const editedSegment = extractSpeechInsertion(finalText, item.insertion);
  if (editedSegment === null || !isSafeSpeechCorrectionCandidate(item.transcript, editedSegment, "")) return;
  for (const fix of extractCorrections(item.transcript, editedSegment)) await recordSpeechCorrection(fix.heard, fix.corrected);
}
type BrowserSpeechResult = { isFinal: boolean; 0: { transcript: string } };
type BrowserSpeechEvent = { resultIndex: number; results: ArrayLike<BrowserSpeechResult> };
type BrowserSpeechErrorEvent = { error: string };
type BrowserSpeechRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechErrorEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;
type SpeechRecognitionWindow = Window & {
  SpeechRecognition?: BrowserSpeechRecognitionConstructor;
  webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
};

/**
 * Native speech recognition using @capacitor-community/speech-recognition
 */
const useNativeSpeechRecognition = (onResult: (text: string) => void, getCurrentText?: () => string, getInsertionRange?: () => SpeechInsertionRange, onResultAtRange?: (text: string, range: SpeechInsertionRange, initialText: string) => void, onInterimResult?: (text: string, range: SpeechInsertionRange, initialText: string) => void) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();
  const accumulatedRef = useRef<string>("");
  const emittedRef = useRef<PendingSpeechCorrection[]>([]);
  const initialContentRef = useRef("");
  const getCurrentTextRef = useRef(getCurrentText);
  getCurrentTextRef.current = getCurrentText;
  const getInsertionRangeRef = useRef(getInsertionRange);
  getInsertionRangeRef.current = getInsertionRange;
  const capturedInsertionRangeRef = useRef<{ start: number; end: number } | null>(null);
  const listenerCleanupRef = useRef<(() => void) | null>(null);
  const stopFallbackRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const restartAttemptsRef = useRef(0);
  const userStoppedRef = useRef(false);
  const nativeTranscriptRef = useRef(new NativeSpeechTranscriptAccumulator());
  const finalizedRef = useRef(false);
  const startTonePlayedRef = useRef(false);
  const stopTonePlayedRef = useRef(false);

  const learnCorrections = useCallback(async (finalText: string) => {
    const pending = emittedRef.current;
    emittedRef.current = [];
    await learnFromSavedInsertion(pending, finalText);
  }, []);

  const finalize = useCallback(async () => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    userStoppedRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (stopFallbackRef.current !== null) {
      window.clearTimeout(stopFallbackRef.current);
      stopFallbackRef.current = null;
    }
    listenerCleanupRef.current?.();
    listenerCleanupRef.current = null;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    const raw = nativeTranscriptRef.current.getTranscript();
    nativeTranscriptRef.current.reset();
    accumulatedRef.current = "";
    recordingState.set(false);
    if (raw) {
      recordSpeechRecognitionDiagnostic({ source: "android", phase: "final", stage: "provider", candidates: [raw], selected: raw });
      let processed = raw;
      try {
        processed = await processWithFSIE(raw);
      } catch (error) {
        console.error("Speech text processing failed:", error);
        toast({ title: "Text formatting unavailable", description: "Your recognised words were kept without automatic formatting.", variant: "destructive" });
      }
      recordSpeechRecognitionDiagnostic({ source: "android", phase: "final", stage: "formatted", candidates: [processed], selected: processed });
      const initialText = initialContentRef.current;
      const range = capturedInsertionRangeRef.current ?? { start: initialText.length, end: initialText.length };
      const insertion = buildSpeechInsertion(initialText, processed, range);
      recordSpeechRecognitionDiagnostic({ source: "android", phase: "final", stage: "insertion", candidates: [insertion.transcript], selected: insertion.transcript });
      emittedRef.current = [{ transcript: processed, insertion }];
      if (onResultAtRange) onResultAtRange(processed, range, initialText);
      else onResult(processed);
    }
    if (!stopTonePlayedRef.current) {
      stopTonePlayedRef.current = true;
      playSound("gentle");
    }
    capturedInsertionRangeRef.current = null;
    setIsListening(false);
    setIsProcessing(false);
  }, [onResult, onResultAtRange, toast]);

  const startListening = useCallback(async (_autoEnhance: boolean = false, _context?: string) => {
    if (isListening || isProcessing) return;
    // Prime/resume audio while the tap is still a trusted user gesture. The
    // actual start tone remains delayed until recognition has started.
    prepareSoundPlayback();
    await dismissKeyboardBeforePermission();
    if (!confirmSpeechProcessingDisclosure()) return;
    initialContentRef.current = getCurrentTextRef.current?.() ?? "";
    capturedInsertionRangeRef.current = getCapturedRange(initialContentRef.current, getInsertionRangeRef.current);
    try {
      const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");

      const { available } = await SpeechRecognition.available();
      if (!available) {
        finalizedRef.current = true;
        capturedInsertionRangeRef.current = null;
        toast({ title: "Not supported", description: "Speech recognition not available on this device.", variant: "destructive" });
        return;
      }

      const currentPerms = await SpeechRecognition.checkPermissions();
      if (currentPerms.speechRecognition !== "granted") {
        const perms = await SpeechRecognition.requestPermissions();
        if (perms.speechRecognition !== "granted") {
          finalizedRef.current = true;
          capturedInsertionRangeRef.current = null;
          toast({ title: "Microphone permission unavailable", description: "Voice input cannot start without speech-recognition permission. Other app features remain available.", variant: "destructive" });
          return;
        }
      }

      accumulatedRef.current = "";
      startTonePlayedRef.current = false;
      stopTonePlayedRef.current = false;
      nativeTranscriptRef.current.reset();
      restartAttemptsRef.current = 0;
      userStoppedRef.current = false;
      emittedRef.current = [];
      finalizedRef.current = false;
      if (stopFallbackRef.current) window.clearTimeout(stopFallbackRef.current);
      setIsListening(true);
      setIsProcessing(false);
      recordingState.set(true);
      toast({ title: "Listening…", description: "Tap the mic again to stop." });

      // Restart the native recognizer with bounded backoff. Every failed
      // restart schedules the next attempt instead of silently stopping after
      // the second failure.
      const startNativeSession = async (): Promise<void> => {
        nativeTranscriptRef.current.beginSession();
        try {
          await SpeechRecognition.start({
            language: getSpeechRecognitionLanguage(typeof navigator !== "undefined" ? navigator.language : undefined),
            maxResults: 1,
            partialResults: true,
            popup: false,
          });
          if (!startTonePlayedRef.current) {
            startTonePlayedRef.current = true;
            playSound("gentle");
          }
        } catch (error) {
          console.warn("Native speech session restart failed:", error);
          nativeTranscriptRef.current.endSession();
          if (finalizedRef.current || userStoppedRef.current) return;
          if (restartAttemptsRef.current >= 5) {
            void finalize();
            return;
          }
          const retryDelay = getSpeechRestartDelay(restartAttemptsRef.current);
          restartAttemptsRef.current += 1;
          restartTimerRef.current = window.setTimeout(() => {
            restartTimerRef.current = null;
            if (finalizedRef.current || userStoppedRef.current) return;
            void startNativeSession();
          }, retryDelay);
        }
      };

      try {
        const partialListener = await SpeechRecognition.addListener("partialResults", (data: { matches?: string[] }) => {
          // Android partialResults callbacks contain a fresh full hypothesis,
          // not incremental text to append. Replace the previous snapshot.
          if (finalizedRef.current || !nativeTranscriptRef.current.isActive()) return;
          const text = selectLatestSpeechHypothesis(data.matches);
          recordSpeechRecognitionDiagnostic({ source: "android", phase: "partial", candidates: data.matches ?? [], selected: text });
          if (text) {
            restartAttemptsRef.current = 0;
            nativeTranscriptRef.current.updateHypothesis(text);
            accumulatedRef.current = nativeTranscriptRef.current.getTranscript();
            const range = capturedInsertionRangeRef.current ?? { start: initialContentRef.current.length, end: initialContentRef.current.length };
            // Render all earlier pause-separated segments plus this segment.
            // Passing only "text" here caused each resumed phrase to replace prior speech.
            onInterimResult?.(accumulatedRef.current, range, initialContentRef.current);
          }
        });
        let stateListener: { remove: () => Promise<void> };
        try {
          stateListener = await SpeechRecognition.addListener("listeningState", (data: { status?: "started" | "stopped" }) => {
            if (finalizedRef.current) return;
            if (userStoppedRef.current) {
              if (data.status === "stopped") void finalize();
              return;
            }
            if (data.status === "started") {
              // Count only consecutive failed restarts; a successfully resumed
              // session must allow the user to pause and speak again later.
              nativeTranscriptRef.current.beginSession();
              restartAttemptsRef.current = 0;
              return;
            }
            if (data.status === "stopped") {
              // Some Android recognizers emit duplicate stopped transitions.
              // Commit only the active session; late repeats cannot duplicate text.
              if (!nativeTranscriptRef.current.endSession()) return;
              accumulatedRef.current = nativeTranscriptRef.current.getTranscript();
              if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
              if (restartAttemptsRef.current >= 5) {
                void finalize();
                return;
              }
              const delay = getSpeechRestartDelay(restartAttemptsRef.current);
              restartAttemptsRef.current += 1;
              restartTimerRef.current = window.setTimeout(() => {
                restartTimerRef.current = null;
                if (finalizedRef.current || userStoppedRef.current) return;
                void startNativeSession();
              }, delay);
            }
          });
        } catch (error) {
          await partialListener.remove();
          throw error;
        }
        listenerCleanupRef.current?.();
        listenerCleanupRef.current = () => {
          void partialListener.remove();
          void stateListener.remove();
        };
        await startNativeSession();
      } catch (err) {
        listenerCleanupRef.current?.();
        listenerCleanupRef.current = null;
        finalizedRef.current = true;
        recordingState.set(false);
        setIsListening(false);
        setIsProcessing(false);
        console.error("Native speech start failed:", err);
        toast({ title: "Could not start voice input", description: "The device speech-recognition service could not start. Please try again.", variant: "destructive" });
      }
    } catch (error) {
      finalizedRef.current = true;
      capturedInsertionRangeRef.current = null;
      listenerCleanupRef.current?.();
      listenerCleanupRef.current = null;
      console.error("Native speech setup failed:", error);
      setIsListening(false);
      setIsProcessing(false);
      recordingState.set(false);
      toast({ title: "Voice input unavailable", description: "Daily Nova could not access the device speech-recognition service.", variant: "destructive" });
    }
  }, [isListening, isProcessing, toast, finalize, onInterimResult]);

  const stopListening = useCallback(async () => {
    if (finalizedRef.current) return;
    userStoppedRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    recordingState.set(false);
    setIsListening(false);
    setIsProcessing(true);
    if (stopFallbackRef.current !== null) window.clearTimeout(stopFallbackRef.current);
    // Wait for the native plugin's stopped event so its final partial result can arrive.
    stopFallbackRef.current = window.setTimeout(() => void finalize(), 3000);
    try {
      const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
      await SpeechRecognition.stop();
    } catch (error) {
      console.warn("Native speech stop reported an error; waiting for safe finalization.", error);
    }
  }, [finalize]);

  useEffect(() => () => {
    recordingState.set(false);
    userStoppedRef.current = true;
    finalizedRef.current = true;
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    if (stopFallbackRef.current !== null) window.clearTimeout(stopFallbackRef.current);
    listenerCleanupRef.current?.();
    listenerCleanupRef.current = null;
    (async () => {
      try {
        const { SpeechRecognition } = await import("@capacitor-community/speech-recognition");
        await SpeechRecognition.stop();
      } catch { /* The browser may have already ended the recognition session. */ }
    })();
  }, []);

  return { isListening, isProcessing, isSupported: true, startListening, stopListening, learnCorrections };
};

const useWebSpeechRecognition = (onResult: (text: string) => void, getCurrentText?: () => string, getInsertionRange?: () => SpeechInsertionRange, onResultAtRange?: (text: string, range: SpeechInsertionRange, initialText: string) => void, onInterimResult?: (text: string, range: SpeechInsertionRange, initialText: string) => void) => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSupported] = useState(() => {
    if (typeof window === "undefined") return false;
    const speechWindow = window as SpeechRecognitionWindow;
    return !!(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
  });
  const { toast } = useToast();
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const processedRef = useRef(false);
  const stopFallbackRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const restartAttemptsRef = useRef(0);
  const userStoppedRef = useRef(false);
  const fatalErrorRef = useRef(false);
  const browserSegmentsRef = useRef<Map<number, BrowserSpeechSegment>>(new Map());
  const completedBrowserSegmentsRef = useRef<string[]>([]);
  const latestTranscriptRef = useRef<string>("");
  const emittedRef = useRef<PendingSpeechCorrection[]>([]);
  const initialContentRef = useRef("");
  const getCurrentTextRef = useRef(getCurrentText);
  getCurrentTextRef.current = getCurrentText;
  const getInsertionRangeRef = useRef(getInsertionRange);
  getInsertionRangeRef.current = getInsertionRange;
  const capturedInsertionRangeRef = useRef<{ start: number; end: number } | null>(null);
  const startTonePlayedRef = useRef(false);
  const stopTonePlayedRef = useRef(false);

  const learnCorrections = useCallback(async (finalText: string) => {
    const pending = emittedRef.current;
    emittedRef.current = [];
    await learnFromSavedInsertion(pending, finalText);
  }, []);

  const emitAndReset = useCallback(async () => {
    if (processedRef.current) return;
    processedRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (stopFallbackRef.current !== null) {
      window.clearTimeout(stopFallbackRef.current);
      stopFallbackRef.current = null;
    }
    const text = latestTranscriptRef.current.trim();
    recordSpeechRecognitionDiagnostic({ source: "browser", phase: "final", stage: "provider", candidates: text ? [text] : [], selected: text });
    browserSegmentsRef.current.clear();
    completedBrowserSegmentsRef.current = [];
    latestTranscriptRef.current = "";
    setIsListening(false);
    recordingState.set(false);
    if (!text) {
      if (!stopTonePlayedRef.current) {
        stopTonePlayedRef.current = true;
        playSound("gentle");
      }
      setIsProcessing(false);
      capturedInsertionRangeRef.current = null;
      recognitionRef.current = null;
      return;
    }
    recognitionRef.current = null;
    setIsProcessing(true);
    let finalText = text;
    try {
      finalText = await processWithFSIE(text);
    } catch (error) {
      console.error("Speech text processing failed:", error);
      toast({ title: "Text formatting unavailable", description: "Your recognised words were kept without automatic formatting.", variant: "destructive" });
    }
    recordSpeechRecognitionDiagnostic({ source: "browser", phase: "final", stage: "formatted", candidates: [finalText], selected: finalText });
    const initialText = initialContentRef.current;
    const range = capturedInsertionRangeRef.current ?? { start: initialText.length, end: initialText.length };
    const insertion = buildSpeechInsertion(initialText, finalText, range);
    recordSpeechRecognitionDiagnostic({ source: "browser", phase: "final", stage: "insertion", candidates: [insertion.transcript], selected: insertion.transcript });
    emittedRef.current = [{ transcript: finalText, insertion }];
    if (onResultAtRange) onResultAtRange(finalText, range, initialText);
    else onResult(finalText);
    capturedInsertionRangeRef.current = null;
    if (!stopTonePlayedRef.current) {
      stopTonePlayedRef.current = true;
      playSound("gentle");
    }
    setIsProcessing(false);
  }, [onResult, onResultAtRange, toast]);

  const startListening = useCallback(async (_autoEnhance: boolean = false, _context?: string) => {
    if (isListening || isProcessing) return;
    // Prime/resume audio while the tap is still a trusted user gesture. The
    // actual start tone remains delayed until recognition has started.
    prepareSoundPlayback();
    if (!isSupported) {
      toast({ title: "Not supported", description: "Speech recognition is not supported in your browser.", variant: "destructive" });
      return;
    }

    await dismissKeyboardBeforePermission();
    if (!confirmSpeechProcessingDisclosure()) return;
    initialContentRef.current = getCurrentTextRef.current?.() ?? "";
    capturedInsertionRangeRef.current = getCapturedRange(initialContentRef.current, getInsertionRangeRef.current);

    browserSegmentsRef.current.clear();
    completedBrowserSegmentsRef.current = [];
    latestTranscriptRef.current = "";
    emittedRef.current = [];
    startTonePlayedRef.current = false;
    stopTonePlayedRef.current = false;
    restartAttemptsRef.current = 0;
    userStoppedRef.current = false;
    fatalErrorRef.current = false;
    processedRef.current = false;

    const speechWindow = window as SpeechRecognitionWindow;
    const SR = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = getSpeechRecognitionLanguage(typeof navigator !== "undefined" ? navigator.language : undefined);

    recognition.onstart = () => {
      if (!startTonePlayedRef.current) {
        startTonePlayedRef.current = true;
        playSound("gentle");
      }
      setIsListening(true);
      recordingState.set(true);
      recognitionRef.current = recognition;
    };

    recognition.onresult = (event: BrowserSpeechEvent) => {
      // resultIndex identifies the first changed entry. Stable earlier segments
      // remain committed; changed interim entries replace their prior snapshot.
      browserSegmentsRef.current = updateBrowserSpeechSegments(
        browserSegmentsRef.current,
        event.resultIndex,
        event.results,
      );
      const orderedSegments = [...browserSegmentsRef.current.entries()]
        .sort(([left], [right]) => left - right)
        .map(([, segment]) => segment.transcript)
        .filter(Boolean);
      const liveText = buildBrowserSpeechTranscript(browserSegmentsRef.current, completedBrowserSegmentsRef.current);
      if (liveText) restartAttemptsRef.current = 0;
      latestTranscriptRef.current = liveText;
      recordSpeechRecognitionDiagnostic({ source: "browser", phase: "partial", candidates: orderedSegments, selected: liveText });
      if (liveText) {
        const range = capturedInsertionRangeRef.current ?? { start: initialContentRef.current.length, end: initialContentRef.current.length };
        onInterimResult?.(liveText, range, initialContentRef.current);
      }
    };

    recognition.onend = () => {
      // Keep the same user-initiated dictation session alive across provider
      // pauses/network interruptions. Only a manual Stop or fatal error finalizes.
      if (userStoppedRef.current || fatalErrorRef.current || processedRef.current) {
        void emitAndReset();
        return;
      }
      // A restarted Web Speech recognizer may reset resultIndex to zero.
      // Commit the current session before restarting so new interim results
      // cannot overwrite phrases spoken before the pause.
      const completedPhrase = buildBrowserSpeechTranscript(browserSegmentsRef.current);
      if (completedPhrase) completedBrowserSegmentsRef.current.push(completedPhrase);
      browserSegmentsRef.current.clear();
      latestTranscriptRef.current = completedBrowserSegmentsRef.current.join(" ").replace(/\s+/g, " ").trim();
      if (restartAttemptsRef.current >= 5) {
        void emitAndReset();
        return;
      }
      const delay = Math.min(1200, 250 * (2 ** restartAttemptsRef.current));
      restartAttemptsRef.current += 1;
      restartTimerRef.current = window.setTimeout(() => {
        restartTimerRef.current = null;
        if (userStoppedRef.current || fatalErrorRef.current || processedRef.current) return;
        try {
          recognition.start();
          recognitionRef.current = recognition;
        } catch (error) {
          console.warn("Browser speech session restart failed:", error);
          if (restartAttemptsRef.current >= 5) void emitAndReset();
          else recognition.onend?.();
        }
      }, delay);
    };

    recognition.onerror = (event: BrowserSpeechErrorEvent) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed" || event.error === "audio-capture") {
        fatalErrorRef.current = true;
        toast({ title: event.error === "audio-capture" ? "Microphone unavailable" : "Microphone denied", description: event.error === "audio-capture" ? "The browser could not access a microphone. Check its connection and permission." : "Allow microphone access in browser settings.", variant: "destructive" });
        emitAndReset();
        return;
      }
      if (event.error === "no-speech") {
        toast({ title: "No speech detected", description: "Try again and speak after the microphone starts." });
      } else if (event.error === "network") {
        toast({ title: "Speech service unavailable", description: "The browser speech service could not connect. Try again when it is available.", variant: "destructive" });
      } else if (event.error !== "aborted" && event.error !== "not-allowed") {
        console.error("Speech recognition error:", event.error);
        toast({ title: "Voice input stopped", description: "The browser speech service ended unexpectedly. Please try again.", variant: "destructive" });
      }
      if (event.error === "aborted" && userStoppedRef.current) void emitAndReset();
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      toast({ title: "Listening…", description: "Tap the mic again when you're done." });
    } catch (error) {
      console.error("Error starting recognition:", error);
      processedRef.current = true;
      recognitionRef.current = null;
      capturedInsertionRangeRef.current = null;
      setIsListening(false);
      setIsProcessing(false);
      recordingState.set(false);
      toast({ title: "Could not start voice input", description: "The browser speech service could not start. Please try again.", variant: "destructive" });
    }
  }, [isListening, isProcessing, isSupported, toast, emitAndReset, onInterimResult]);

  const stopListening = useCallback(() => {
    if (processedRef.current) return;
    userStoppedRef.current = true;
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    recordingState.set(false);
    setIsListening(false);
    setIsProcessing(true);
    const inst = recognitionRef.current;
    if (inst) {
      try { inst.stop(); } catch { /* The recognition engine may already have stopped. */ }
      // Hard fallback: if onend never fires (happens in some Android WebViews),
      // force-finalize after 600ms so the mic toggle is never stuck on "Listening…".
      if (stopFallbackRef.current !== null) window.clearTimeout(stopFallbackRef.current);
      stopFallbackRef.current = window.setTimeout(() => {
        try { inst.abort(); } catch { /* The recognition engine may already have stopped. */ }
        void emitAndReset();
      }, 1600);
    } else {
      emitAndReset();
    }
  }, [emitAndReset]);

  useEffect(() => () => {
    processedRef.current = true;
    userStoppedRef.current = true;
    recordingState.set(false);
    if (restartTimerRef.current !== null) window.clearTimeout(restartTimerRef.current);
    if (stopFallbackRef.current !== null) window.clearTimeout(stopFallbackRef.current);
    const inst = recognitionRef.current;
    recognitionRef.current = null;
    if (inst) {
      // Detach callbacks before aborting so an unmounted screen cannot receive
      // late provider events or commit a stale transcript.
      inst.onstart = null;
      inst.onresult = null;
      inst.onend = null;
      inst.onerror = null;
      try { inst.abort(); } catch { /* The recognition engine may have already stopped. */ }
    }
  }, []);

  return { isListening, isProcessing, isSupported, startListening, stopListening, learnCorrections };
};

export const useSpeechRecognition = ({ onResult, getCurrentText, getInsertionRange, onResultAtRange, onInterimResult }: UseSpeechRecognitionProps) => {
  // Both implementations must be called on every render to preserve React's
  // hook order. Only the implementation matching the current platform is used.
  const nativeRecognition = useNativeSpeechRecognition(onResult, getCurrentText, getInsertionRange, onResultAtRange, onInterimResult);
  const webRecognition = useWebSpeechRecognition(onResult, getCurrentText, getInsertionRange, onResultAtRange, onInterimResult);

  return Capacitor.isNativePlatform() ? nativeRecognition : webRecognition;
};
