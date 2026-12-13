const TAGS_KEY = "dailynova_tags";

export const getTags = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(TAGS_KEY) || "[]");
    return Array.isArray(parsed)
      ? Array.from(new Set(parsed.filter((tag): tag is string => typeof tag === "string" && tag.trim().length > 0)))
      : [];
  } catch {
    return [];
  }
};

export const saveTags = (tags: string[]): void => {
  try {
    localStorage.setItem(TAGS_KEY, JSON.stringify(Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean)))));
  } catch {
    // Tag edits remain local; storage warnings are handled by the shared storage layer.
  }
};

export const ensureTagExists = (tag: string): void => {
  const name = tag.trim();
  if (!name) return;
  const current = getTags();
  if (!current.some((item) => item.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    saveTags([...current, name].sort((a, b) => a.localeCompare(b)));
  }
};
