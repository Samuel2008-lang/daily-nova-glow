import { describe, it, expect } from "bun:test";
import { formatVoiceText } from "./speech-format";
import { formatSpeechText } from "../../packages/fsie/src/index";

describe("application speech formatter", () => {
  it("uses the exact formatter used by the production FSIE pipeline", () => {
    const samples = [
      "hello there period how are you question mark",
      "buy eggs comma milk exclamation mark",
      "the comma is a punctuation mark",
      "the period drama was excellent",
      "first thought new paragraph second thought",
    ];
    for (const sample of samples) {
      expect(formatVoiceText(sample)).toBe(formatSpeechText(sample));
    }
  });

  it("preserves ordinary punctuation words", () => {
    expect(formatVoiceText("the comma is a punctuation mark")).toBe("The comma is a punctuation mark.");
    expect(formatVoiceText("the question mark was missing")).toBe("The question mark was missing.");
    expect(formatVoiceText("an exclamation mark is used here")).toBe("An exclamation mark is used here.");
    expect(formatVoiceText("my colon hurts")).toBe("My colon hurts.");
    expect(formatVoiceText("the period drama was excellent")).toBe("The period drama was excellent.");
    expect(formatVoiceText("that was a long period")).toBe("That was a long period.");
  });

  it("formats explicit punctuation and layout commands", () => {
    expect(formatVoiceText("hello there period how are you question mark"))
      .toBe("Hello there. How are you?");
    expect(formatVoiceText("buy eggs comma milk exclamation mark"))
      .toBe("Buy eggs, milk!");
    expect(formatVoiceText("first thought new paragraph second thought"))
      .toBe("First thought.\n\nSecond thought.");
  });
});
