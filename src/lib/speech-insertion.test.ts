import { describe, expect, it } from "bun:test";
import { insertSpeechAtRange } from "./speech-insertion";

describe("insertSpeechAtRange", () => {
  it("inserts at the captured caret instead of appending", () => {
    expect(insertSpeechAtRange("hello world", "beautiful", { start: 6, end: 6 })).toBe("hello beautiful world");
  });
  it("replaces the selection captured when recording started", () => {
    expect(insertSpeechAtRange("hello old world", "new", { start: 6, end: 9 })).toBe("hello new world");
  });
  it("adds a word boundary at the end of a word", () => {
    expect(insertSpeechAtRange("hello", "world", { start: 5, end: 5 })).toBe("hello world");
  });
  it("does not add spaces around punctuation", () => {
    expect(insertSpeechAtRange("Hello world", ",", { start: 5, end: 5 })).toBe("Hello, world");
  });
  it("clamps a stale selection safely when text length changes", () => {
    expect(insertSpeechAtRange("abc", "x", { start: 50, end: 70 })).toBe("abc x");
  });
  it("leaves the editor unchanged for an empty transcript", () => {
    expect(insertSpeechAtRange("hello", "  ", { start: 2, end: 2 })).toBe("hello");
  });
});
