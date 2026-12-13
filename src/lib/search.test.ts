import { describe, expect, it } from "bun:test";
import { filterSearchResults, type SearchResult } from "./search";

const entries: SearchResult[] = [
  { id: "n1", section: "notes", title: "Physics", excerpt: "Motion and force", category: "School", updatedAt: "2026-12-01T10:00:00.000Z", href: "/notes?n1" },
  { id: "t1", section: "tasks", title: "Read chapter", excerpt: "Physics revision", category: "Study", updatedAt: "2026-12-03T10:00:00.000Z", href: "/tasks?t1" },
  { id: "h1", section: "habits", title: "Daily reading", excerpt: "Ten pages", category: "Learning", updatedAt: "2026-12-02T10:00:00.000Z", href: "/habits?h1" },
  { id: "d1", section: "diary", title: "Diary entry", excerpt: "School was interesting", category: "School", updatedAt: "2026-12-04T10:00:00.000Z", href: "/diary?d1" },
  { id: "j1", section: "journal", title: "Journal entry", excerpt: "An idea about robotics", category: "Ideas", updatedAt: "2026-12-05T10:00:00.000Z", href: "/journal?j1" },
];

describe("unified local search", () => {
  it("searches content across all five sections", () => {
    expect(filterSearchResults(entries, "physics").map((item) => item.id)).toEqual(["t1", "n1"]);
  });

  it("matches titles, body text and categories without case sensitivity", () => {
    expect(filterSearchResults(entries, "ROBOTICS").map((item) => item.id)).toEqual(["j1"]);
    expect(filterSearchResults(entries, "school").map((item) => item.id)).toEqual(["d1", "n1"]);
  });

  it("filters to a selected section", () => {
    expect(filterSearchResults(entries, "", "diary").map((item) => item.id)).toEqual(["d1"]);
  });

  it("trims query whitespace and sorts newest first", () => {
    expect(filterSearchResults(entries, "  ").map((item) => item.id)).toEqual(["j1", "d1", "t1", "h1", "n1"]);
  });

  it("returns an empty list when no item matches", () => {
    expect(filterSearchResults(entries, "not-found")).toEqual([]);
  });
});
