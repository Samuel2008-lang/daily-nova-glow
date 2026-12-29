import { storage } from "@/lib/storage";

const TAGS_KEY = "dailynova_tags";
const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((tag) => typeof tag === "string" && tag.trim().length > 0);

export const getTags = (): string[] => {
  const tags = storage.getJsonValue(TAGS_KEY, isStringArray, []);
  return Array.from(new Set(tags.map((tag) => tag.trim())));
};

export const saveTags = (tags: string[]): void => {
  const normalized = Array.from(new Set(tags.map((tag) => tag.trim()).filter(Boolean)));
  storage.setJsonValue(TAGS_KEY, normalized, isStringArray);
};

export const ensureTagExists = (tag: string): void => {
  const name = tag.trim();
  if (!name) return;
  const current = getTags();
  if (!current.some((item) => item.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    saveTags([...current, name].sort((a, b) => a.localeCompare(b)));
  }
};
