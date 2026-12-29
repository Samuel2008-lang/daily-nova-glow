import { describe, expect, it } from "bun:test";
import { countAdjacentRepeatedPhrases } from "./speech-recognition-diagnostics";

describe("privacy-safe speech diagnostics", () => {
  it("detects adjacent repeated words without modifying them", () => {
    expect(countAdjacentRepeatedPhrases("hello hello")).toBe(1);
    expect(countAdjacentRepeatedPhrases("yes yes")).toBe(1);
  });

  it("detects repeated multi-word phrases", () => {
    expect(countAdjacentRepeatedPhrases("thank you thank you")).toBe(1);
  });

  it("does not flag separated words as adjacent duplication", () => {
    expect(countAdjacentRepeatedPhrases("hello there hello")).toBe(0);
  });

  it("does not treat normal unique speech as repeated", () => {
    expect(countAdjacentRepeatedPhrases("I really appreciate your help")).toBe(0);
  });
});
