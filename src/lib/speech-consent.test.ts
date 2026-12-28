import { afterAll, describe, expect, it } from "bun:test";
import {
  getSpeechRecognitionLanguage,
  requestSpeechProcessingDisclosure,
  SPEECH_DISCLOSURE_KEY,
  SPEECH_DISCLOSURE_MESSAGE,
} from "./speech-consent";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
afterAll(() => {
  if (originalLocalStorage) Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

describe("speech privacy disclosure", () => {
  it("uses a short, plain-language explanation", () => {
    expect(SPEECH_DISCLOSURE_MESSAGE.length).toBeLessThan(180);
    expect(SPEECH_DISCLOSURE_MESSAGE).toContain("turns your voice into text");
  });

  it("asks before first use and stores an explicit acceptance locally", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    let prompted = 0;
    expect(requestSpeechProcessingDisclosure(storage, () => { prompted += 1; return true; })).toBe(true);
    expect(prompted).toBe(1);
    expect(values.get(SPEECH_DISCLOSURE_KEY)).toBe("accepted");
    expect(requestSpeechProcessingDisclosure(storage, () => { prompted += 1; return true; })).toBe(true);
    expect(prompted).toBe(1);
  });

  it("does not continue or remember a declined disclosure", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) };
    expect(requestSpeechProcessingDisclosure(storage, () => false)).toBe(false);
    expect(values.has(SPEECH_DISCLOSURE_KEY)).toBe(false);
  });

  it("asks again if local storage cannot remember the decision", () => {
    const storage = {
      getItem: () => { throw new Error("storage unavailable"); },
      setItem: () => { throw new Error("storage unavailable"); },
    };
    expect(requestSpeechProcessingDisclosure(storage, () => true)).toBe(true);
    expect(requestSpeechProcessingDisclosure(storage, () => false)).toBe(false);
  });
});

describe("speech recognition locale", () => {
  it("uses the device language and regional locale when valid", () => {
    expect(getSpeechRecognitionLanguage("en-NG")).toBe("en-NG");
    expect(getSpeechRecognitionLanguage("fr-CA")).toBe("fr-CA");
    expect(getSpeechRecognitionLanguage("yo-NG")).toBe("yo-NG");
  });

  it("falls back safely when the locale is missing or invalid", () => {
    expect(getSpeechRecognitionLanguage()).toBe("en-US");
    expect(getSpeechRecognitionLanguage("not_a_locale")).toBe("en-US");
  });
});
