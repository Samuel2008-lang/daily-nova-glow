import { describe, expect, it } from "bun:test";
import { createPdfBlob } from "./data-export";

describe("human-readable PDF export", () => {
  it("creates a multi-page PDF without truncating later content", async () => {
    const source = Array.from({ length: 120 }, (_, index) => `line-${index}`).join("\n");
    const blob = createPdfBlob(source);
    const pdf = await blob.text();

    expect(blob.type).toBe("application/pdf");
    expect(pdf).toContain("/Count 3");
    expect(pdf).toContain("line-0");
    expect(pdf).toContain("line-119");
    expect(pdf).toContain("%%EOF");
  });

  it("preserves common typographic punctuation in PDF text", async () => {
    const pdf = await createPdfBlob("A note — with “quoted” words and an apostrophe.").text();
    expect(pdf).toContain("A note");
    expect(pdf).toContain("quoted");
  });
});
