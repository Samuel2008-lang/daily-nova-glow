import { describe, expect, it } from "bun:test";
import { getSpeechRestartDelay } from "./speech-session";

describe("speech session restart backoff", () => {
  it("starts with a short pause and increases on repeated failures", () => {
    expect(getSpeechRestartDelay(0)).toBe(250);
    expect(getSpeechRestartDelay(1)).toBe(500);
    expect(getSpeechRestartDelay(2)).toBe(1000);
  });

  it("caps the delay and handles invalid attempts safely", () => {
    expect(getSpeechRestartDelay(3)).toBe(1200);
    expect(getSpeechRestartDelay(20)).toBe(1200);
    expect(getSpeechRestartDelay(-2)).toBe(250);
    expect(getSpeechRestartDelay(Number.NaN)).toBe(250);
  });
});
