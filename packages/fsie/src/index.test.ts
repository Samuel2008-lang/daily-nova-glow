import { describe, expect, it } from "bun:test";
import { processSpeechText, type FSIECorrection } from "./index";

describe("FSIE text processing", () => {
  it("returns empty input unchanged", () => {
    expect(processSpeechText("")).toEqual({ text: "", appliedCorrections: [] });
  });

  it("formats spoken punctuation without changing the words", () => {
    const result = processSpeechText("hello there period how are you question mark");
    expect(result.text).toBe("Hello there. How are you?");
    expect(result.appliedCorrections).toEqual([]);
  });

  it("supports spoken paragraph and line-break commands", () => {
    expect(processSpeechText("first thought new paragraph second thought").text)
      .toBe("First thought.\n\nSecond thought.");
    expect(processSpeechText("first line next line second line").text)
      .toBe("First line.\nSecond line.");
  });

  it("applies only explicitly supplied, whole-phrase corrections", () => {
    const corrections: FSIECorrection[] = [
      { heard: "forgex", replacement: "ForgeX" },
      { heard: "wassap", replacement: "WhatsApp" },
    ];
    const result = processSpeechText("forgex sent wassap", { corrections });
    expect(result.text).toBe("ForgeX sent WhatsApp.");
    expect(result.appliedCorrections).toEqual([
      { heard: "forgex", replacement: "ForgeX" },
      { heard: "wassap", replacement: "WhatsApp" },
    ]);
  });

  it("uses longest matching phrase first and never matches inside another word", () => {
    const corrections: FSIECorrection[] = [
      { heard: "york", replacement: "Yorkshire" },
      { heard: "new york", replacement: "New York" },
    ];
    expect(processSpeechText("i live in new york and use yorker", { corrections }).text)
      .toBe("I live in New York and use yorker.");
  });

  it("does not infer or invent corrections that were not supplied", () => {
    expect(processSpeechText("the engine may have heard something incorrectly").text)
      .toBe("The engine may have heard something incorrectly.");
  });

  it("can disable formatting while still applying explicit corrections", () => {
    const result = processSpeechText("forgex period", {
      format: false,
      corrections: [{ heard: "forgex", replacement: "ForgeX" }],
    });
    expect(result.text).toBe("ForgeX period");
  });
});
