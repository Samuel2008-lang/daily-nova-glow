import { describe, expect, it } from "bun:test";
import { isSafeSpeechCorrectionCandidate } from "./speech-corrections";
import {
  buildSpeechInsertion,
  buildBrowserSpeechTranscript,
  buildNativeSpeechTranscript,
  extractSpeechInsertion,
  insertSpeechAtRange,
  reconcileSpeechTranscript,
  selectLatestSpeechHypothesis,
  updateBrowserSpeechSegments,
} from "./speech-insertion";

describe("insertSpeechAtRange", () => {
  it("inserts at the captured caret instead of appending", () => {
    expect(insertSpeechAtRange("hello world", "beautiful", { start: 6, end: 6 }))
      .toBe("hello beautiful world");
  });

  it("replaces the selection captured when recording began", () => {
    expect(insertSpeechAtRange("hello old world", "new", { start: 6, end: 9 }))
      .toBe("hello new world");
  });

  it("adds a word boundary at the end of a word", () => {
    expect(insertSpeechAtRange("hello", "world", { start: 5, end: 5 }))
      .toBe("hello world");
  });

  it("does not add spaces around punctuation", () => {
    expect(insertSpeechAtRange("Hello world", ",", { start: 5, end: 5 }))
      .toBe("Hello, world");
  });

  it("clamps a stale selection safely when text length changes", () => {
    expect(insertSpeechAtRange("abc", "x", { start: 50, end: 70 })).toBe("abc x");
  });

  it("leaves the editor unchanged for an empty transcript", () => {
    expect(insertSpeechAtRange("hello", "  ", { start: 2, end: 2 })).toBe("hello");
  });
});

describe("speech insertion correction boundaries", () => {
  it("extracts edits from only the exact dictated range", () => {
    const insertion = buildSpeechInsertion("Keep this text", "hello forgex today.", { start: 5, end: 5 });
    expect(insertion.value).toBe("Keep hello forgex today. this text");
    expect(extractSpeechInsertion("Keep Hello ForgeX today. this text", insertion))
      .toBe("Hello ForgeX today.");
  });

  it("allows edits inside the dictated range while preserving surrounding anchors", () => {
    const insertion = buildSpeechInsertion("before after", "hello forgex", { start: 7, end: 7 });
    expect(extractSpeechInsertion("before Hello ForgeX after", insertion)).toBe("Hello ForgeX");
  });

  it("rejects learning when surrounding editor text changed", () => {
    const insertion = buildSpeechInsertion("before after", "hello forgex", { start: 7, end: 7 });
    expect(extractSpeechInsertion("changed Hello ForgeX after", insertion)).toBeNull();
  });

  it("rejects appended manual words through the conservative correction gate", () => {
    const insertion = buildSpeechInsertion("", "hello forgex today.", { start: 0, end: 0 });
    const edited = extractSpeechInsertion("Hello ForgeX today and extra words.", insertion);
    expect(edited).toBe("Hello ForgeX today and extra words.");
    expect(isSafeSpeechCorrectionCandidate("Hello forgex today.", edited ?? "", "")).toBe(false);
  });

  it("does not learn from a same-length rewrite without a stable word anchor", () => {
    const insertion = buildSpeechInsertion("", "alpha beta gamma", { start: 0, end: 0 });
    const edited = extractSpeechInsertion("one two three", insertion);
    expect(edited).toBe("one two three");
    expect(isSafeSpeechCorrectionCandidate("alpha beta gamma", edited ?? "", "")).toBe(false);
  });
});


describe("live and final speech reconciliation", () => {
  it("uses a longer final interim hypothesis when the provider has not finalized the last phrase", () => {
    expect(reconcileSpeechTranscript("hello there", "hello there how are you"))
      .toBe("hello there how are you");
  });

  it("does not duplicate an interim phrase already present in finalized words", () => {
    expect(reconcileSpeechTranscript("hello there how are you", "how are you"))
      .toBe("hello there how are you");
  });

  it("joins non-overlapping finalized and interim phrases", () => {
    expect(reconcileSpeechTranscript("hello there", "how are you"))
      .toBe("hello there how are you");
  });

  it("merges a shared word boundary only once", () => {
    expect(reconcileSpeechTranscript("hello there", "there how are you"))
      .toBe("hello there how are you");
  });

  it("handles empty recognition results", () => {
    expect(reconcileSpeechTranscript("", "hello")).toBe("hello");
    expect(reconcileSpeechTranscript("hello", "")).toBe("hello");
  });
});


describe("native speech segment assembly", () => {
  it("keeps earlier speech when a new hypothesis arrives after a pause", () => {
    expect(buildNativeSpeechTranscript(["I finished the first phrase"], "now another phrase"))
      .toBe("I finished the first phrase now another phrase");
  });

  it("does not duplicate a completed segment when there is no active hypothesis", () => {
    expect(buildNativeSpeechTranscript(["Thank you"], ""))
      .toBe("Thank you");
  });

  it("preserves intentional repeated phrases across a pause", () => {
    expect(buildNativeSpeechTranscript(["Thank you"], "Thank you"))
      .toBe("Thank you Thank you");
  });
});

describe("native speech hypothesis snapshots", () => {
  it("uses the latest complete Android hypothesis instead of appending callback snapshots", () => {
    const first = selectLatestSpeechHypothesis(["thank you"]);
    const revised = selectLatestSpeechHypothesis(["thank you very much"]);
    expect(first).toBe("thank you");
    expect(revised).toBe("thank you very much");
  });

  it("does not concatenate alternatives returned in one callback", () => {
    expect(selectLatestSpeechHypothesis(["hello", "yellow", "hullo"])).toBe("hello");
  });

  it("preserves genuine repeated words and phrases inside a hypothesis", () => {
    expect(selectLatestSpeechHypothesis(["yes yes"])).toBe("yes yes");
    expect(selectLatestSpeechHypothesis(["thank you, thank you"])).toBe("thank you, thank you");
  });

  it("handles missing or empty hypotheses", () => {
    expect(selectLatestSpeechHypothesis(undefined)).toBe("");
    expect(selectLatestSpeechHypothesis([])).toBe("");
    expect(selectLatestSpeechHypothesis(["  "])).toBe("");
  });
});


describe("browser speech result snapshots", () => {
  it("updates changed indexes while preserving earlier finalized segments", () => {
    const first = updateBrowserSpeechSegments(new Map(), 0, [
      { isFinal: true, 0: { transcript: "Thank you" } },
      { isFinal: false, 0: { transcript: "very" } },
    ]);
    const revised = updateBrowserSpeechSegments(first, 1, [
      { isFinal: true, 0: { transcript: "Thank you" } },
      { isFinal: false, 0: { transcript: "very much" } },
    ]);
    expect(buildBrowserSpeechTranscript(revised)).toBe("Thank you very much");
  });

  it("commits an interim segment once when it becomes final", () => {
    const interim = updateBrowserSpeechSegments(new Map(), 0, [
      { isFinal: false, 0: { transcript: "hello there" } },
    ]);
    const final = updateBrowserSpeechSegments(interim, 0, [
      { isFinal: true, 0: { transcript: "hello there" } },
    ]);
    expect(buildBrowserSpeechTranscript(final)).toBe("hello there");
  });

  it("preserves intentional repetition across distinct finalized segments", () => {
    const repeated = updateBrowserSpeechSegments(new Map(), 0, [
      { isFinal: true, 0: { transcript: "Thank you" } },
      { isFinal: true, 0: { transcript: "Thank you" } },
    ]);
    expect(buildBrowserSpeechTranscript(repeated)).toBe("Thank you Thank you");
  });

  it("replaces interim snapshots instead of accumulating them", () => {
    const first = updateBrowserSpeechSegments(new Map(), 0, [
      { isFinal: false, 0: { transcript: "Thank" } },
    ]);
    const second = updateBrowserSpeechSegments(first, 0, [
      { isFinal: false, 0: { transcript: "Thank you" } },
    ]);
    expect(buildBrowserSpeechTranscript(second)).toBe("Thank you");
  });

  it("removes stale indexes if the provider shortens its result list", () => {
    const first = updateBrowserSpeechSegments(new Map(), 0, [
      { isFinal: true, 0: { transcript: "one" } },
      { isFinal: true, 0: { transcript: "two" } },
    ]);
    const shortened = updateBrowserSpeechSegments(first, 1, [
      { isFinal: true, 0: { transcript: "one" } },
    ]);
    expect(buildBrowserSpeechTranscript(shortened)).toBe("one");
  });
});
