import { describe, it, expect } from "bun:test";
import { formatVoiceText } from "./speech-format";

describe("formatVoiceText", () => {
  it("turns spoken punctuation into symbols", () => {
    expect(formatVoiceText("hello there period how are you question mark")).toBe(
      "Hello there. How are you?"
    );
  });

  it("handles commas, exclamations, colons and semicolons", () => {
    expect(formatVoiceText("buy eggs comma milk exclamation mark")).toBe("Buy eggs, milk!");
  });

  it("honors spoken layout commands", () => {
    expect(formatVoiceText("first thought new paragraph second thought")).toBe(
      "First thought.\n\nSecond thought."
    );
  });

  it("never rewrites the user's wording", () => {
    const spoken = "wow that was honestly so um surprising genuinely";
    expect(formatVoiceText(spoken).toLowerCase()).toBe(
      "wow that was honestly so um surprising genuinely."
    );
  });

  it("keeps contractions and fixes standalone I", () => {
    expect(formatVoiceText("i think i've got it i'm sure")).toBe("I think I've got it I'm sure.");
  });

  it("keeps ordinary uses of the word period", () => {
    expect(formatVoiceText("the period drama was excellent")).toBe("The period drama was excellent.");
    expect(formatVoiceText("that was a long period")).toBe("That was a long period.");
    expect(formatVoiceText("during this period we learned a lot")).toBe("During this period we learned a lot.");
  });

  it("still recognises period as a clear spoken sentence command", () => {
    expect(formatVoiceText("hello period how are you")).toBe("Hello. How are you.");
    expect(formatVoiceText("hello period")).toBe("Hello.");
  });

  it("preserves period in more ordinary time and topic phrases", () => {
    expect(formatVoiceText("we discussed this period of history")).toBe("We discussed this period of history.");
    expect(formatVoiceText("during a period of uncertainty we adapted")).toBe("During a period of uncertainty we adapted.");
    expect(formatVoiceText("the period was difficult")).toBe("The period was difficult.");
  });

  it("recognises period before a clear transition word", () => {
    expect(formatVoiceText("that is all period however we should continue")).toBe("That is all. However we should continue.");
  });

  it("doesn't duplicate ending punctuation", () => {
    expect(formatVoiceText("done period")).toBe("Done.");
    expect(formatVoiceText("really question mark")).toBe("Really?");
  });

  it("leaves empty input alone", () => {
    expect(formatVoiceText("")).toBe("");
  });
});
