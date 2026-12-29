import { describe, expect, it } from "bun:test";
import { formatSpeechText, processSpeechText, type FSIECorrection } from "./index";

describe("FSIE speech formatting", () => {
  it("returns empty input unchanged", () => {
    expect(processSpeechText("")).toEqual({ text: "", appliedCorrections: [] });
  });

  it("formats spoken punctuation without changing the words", () => {
    expect(formatSpeechText("hello there period how are you question mark"))
      .toBe("Hello there. How are you?");
    expect(formatSpeechText("buy eggs comma milk exclamation mark"))
      .toBe("Buy eggs, milk!");
  });

  it("preserves ordinary mentions of punctuation words", () => {
    expect(formatSpeechText("the comma is a punctuation mark"))
      .toBe("The comma is a punctuation mark.");
    expect(formatSpeechText("comma separated values are common"))
      .toBe("Comma separated values are common.");
    expect(formatSpeechText("the question mark was missing"))
      .toBe("The question mark was missing.");
    expect(formatSpeechText("an exclamation mark is used here"))
      .toBe("An exclamation mark is used here.");
    expect(formatSpeechText("my colon hurts"))
      .toBe("My colon hurts.");
    expect(formatSpeechText("the semicolon is optional"))
      .toBe("The semicolon is optional.");
  });

  it("preserves ordinary uses of period", () => {
    expect(formatSpeechText("the period drama was excellent"))
      .toBe("The period drama was excellent.");
    expect(formatSpeechText("that was a long period"))
      .toBe("That was a long period.");
    expect(formatSpeechText("during this period we learned a lot"))
      .toBe("During this period we learned a lot.");
    expect(formatSpeechText("we discussed this period of history"))
      .toBe("We discussed this period of history.");
  });

  it("recognises period at clear sentence boundaries", () => {
    expect(formatSpeechText("hello period how are you"))
      .toBe("Hello. How are you?");
    expect(formatSpeechText("hello period"))
      .toBe("Hello.");
    expect(formatSpeechText("that is all period however we should continue"))
      .toBe("That is all. However we should continue.");
  });

  it("supports paragraph and line-break commands", () => {
    expect(formatSpeechText("first thought new paragraph second thought"))
      .toBe("First thought.\n\nSecond thought.");
    expect(formatSpeechText("first line next line second line"))
      .toBe("First line.\nSecond line.");
  });

  it("keeps contractions and capitalises standalone I", () => {
    expect(formatSpeechText("i think i've got it i'm sure"))
      .toBe("I think I've got it I'm sure.");
  });

  it("does not paraphrase, invent, or delete dictated wording", () => {
    const spoken = "wow that was honestly so um surprising genuinely";
    expect(formatSpeechText(spoken).toLowerCase())
      .toBe("wow that was honestly so um surprising genuinely.");
  });

  it("adds automatic English punctuation for statements, questions, and greetings", () => {
    expect(formatSpeechText("Good morning everyone how are you"))
      .toBe("Good morning, everyone. How are you?");
    expect(formatSpeechText("I want to study computer science because I love technology"))
      .toBe("I want to study computer science because I love technology.");
    expect(formatSpeechText("Are you coming tomorrow"))
      .toBe("Are you coming tomorrow?");
    expect(formatSpeechText("Hello comma how are you"))
      .toBe("Hello, how are you?");
  });

  it("capitalises common proper nouns such as days and months", () => {
    expect(formatSpeechText("we will meet on monday in january"))
      .toBe("We will meet on Monday in January.");
  });

  it("does not duplicate existing punctuation", () => {
    expect(formatSpeechText("done period")).toBe("Done.");
    expect(formatSpeechText("really question mark")).toBe("Really?");
  });
});

describe("FSIE text processing and corrections", () => {
  it("applies only explicitly supplied, whole-phrase corrections", () => {
    const corrections: FSIECorrection[] = [
      { heard: "forgex", replacement: "ForgeX" },
      { heard: "wassap", replacement: "WhatsApp" },
    ];
    const result = processSpeechText("forgex sent wassap", { corrections });
    expect(result.text).toBe("ForgeX sent WhatsApp.");
    expect(result.appliedCorrections).toEqual(corrections);
  });

  it("uses the longest matching phrase and never matches inside another word", () => {
    const corrections: FSIECorrection[] = [
      { heard: "york", replacement: "Yorkshire" },
      { heard: "new york", replacement: "New York" },
    ];
    expect(processSpeechText("i live in new york and use yorker", { corrections }).text)
      .toBe("I live in New York and use yorker.");
  });

  it("does not infer corrections that were not supplied", () => {
    expect(processSpeechText("the engine may have heard something incorrectly").text)
      .toBe("The engine may have heard something incorrectly.");
  });

  it("can disable formatting while still applying explicit corrections", () => {
    expect(processSpeechText("forgex period", {
      format: false,
      corrections: [{ heard: "forgex", replacement: "ForgeX" }],
    }).text).toBe("ForgeX period");
  });
});
