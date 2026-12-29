export type SearchSection = "all" | "notes" | "tasks" | "habits" | "diary" | "journal";
export type SearchResult = {
  id: string;
  section: Exclude<SearchSection, "all">;
  title: string;
  excerpt: string;
  category?: string;
  updatedAt: string;
  href: string;
};

/** Filters all five personal-content sections locally and sorts newest first. */
export const filterSearchResults = (
  items: SearchResult[],
  query: string,
  section: SearchSection = "all",
): SearchResult[] => {
  const normalized = query.trim().toLocaleLowerCase();
  return items
    .filter((item) => section === "all" || item.section === section)
    .filter((item) => !normalized || [item.title, item.excerpt, item.category || ""]
      .some((value) => value.toLocaleLowerCase().includes(normalized)))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
};
