import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Search as SearchIcon, FileText, CheckSquare, Target, BookOpen, BookMarked, Mic, Square, LoaderCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { insertSpeechAtRange } from "@/lib/speech-insertion";
import { storage } from "@/lib/storage";

import { filterSearchResults, type SearchResult, type SearchSection as Section } from "@/lib/search";

const SECTION_LABELS: Record<Exclude<Section, "all">, string> = {
  notes: "Notes",
  tasks: "Tasks",
  habits: "Habits",
  diary: "Diary",
  journal: "Journal",
};

const SECTION_ICONS = {
  notes: FileText,
  tasks: CheckSquare,
  habits: Target,
  diary: BookOpen,
  journal: BookMarked,
};

const Search = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<Section>("all");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeechRecognition({
    onResult: (transcript) => setQuery((current) => current ? current + " " + transcript : transcript),
    getCurrentText: () => query,
    getInsertionRange: () => ({ start: searchInputRef.current?.selectionStart ?? query.length, end: searchInputRef.current?.selectionEnd ?? query.length }),
    onResultAtRange: (transcript, range, initialText) => setQuery(insertSpeechAtRange(initialText, transcript, range)),
    onInterimResult: (transcript, range, initialText) => setQuery(insertSpeechAtRange(initialText, transcript, range)),
  });

  const results = useMemo(() => {
    const all: SearchResult[] = [
      ...storage.getNotes().map((item) => ({
        id: item.id, section: "notes" as const, title: item.topic || "Untitled note",
        excerpt: item.content, category: item.category, updatedAt: item.updatedAt || item.createdAt,
        href: `/notes?entry=${encodeURIComponent(item.id)}`,
      })),
      ...storage.getTasks().map((item) => ({
        id: item.id, section: "tasks" as const, title: item.title,
        excerpt: item.memo || item.description || "", category: item.category,
        updatedAt: item.completedAt || item.createdAt,
        href: `/tasks?entry=${encodeURIComponent(item.id)}`,
      })),
      ...storage.getHabits().map((item) => ({
        id: item.id, section: "habits" as const, title: item.name,
        excerpt: item.description || "", category: item.category,
        updatedAt: item.createdAt, href: `/habits?entry=${encodeURIComponent(item.id)}`,
      })),
      ...storage.getDiaryEntries().map((item) => ({
        id: item.id, section: "diary" as const, title: "Diary entry",
        excerpt: item.content, category: item.category, updatedAt: item.updatedAt || item.createdAt,
        href: `/diary?entry=${encodeURIComponent(item.id)}`,
      })),
      ...storage.getJournalEntries().map((item) => ({
        id: item.id, section: "journal" as const, title: "Journal entry",
        excerpt: item.content, category: item.category, updatedAt: item.updatedAt || item.createdAt,
        href: `/journal?entry=${encodeURIComponent(item.id)}`,
      })),
    ];

    return filterSearchResults(all, query, section);
  }, [query, section]);

  const groups = (Object.keys(SECTION_LABELS) as Exclude<Section, "all">[])
    .map((key) => ({ key, items: results.filter((item) => item.section === key) }))
    .filter((group) => group.items.length > 0);

  return (
    <main className="container mx-auto px-4 py-8 md:pt-24 pb-28">
      <div className="max-w-3xl mx-auto animate-fade-in">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center gap-3 mb-6">
          <SearchIcon className="w-7 h-7 text-primary" />
          <h1 className="text-3xl font-bold text-primary">Search Daily Nova</h1>
        </div>
        <div className="relative mb-3"><Input ref={searchInputRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder={speech.isListening ? "Listening…" : "Search notes, tasks, habits, diary and journal…"} aria-label="Search all Daily Nova content" className="bg-background/50 pr-12" />{speech.isSupported && <Button type="button" size="icon" variant="ghost" disabled={speech.isProcessing} onClick={() => speech.isListening ? speech.stopListening() : speech.startListening(true, "search")} className={"absolute right-1 top-1/2 -translate-y-1/2 " + (speech.isListening ? "animate-pulse text-primary" : "text-muted-foreground")} aria-label={speech.isListening ? "Stop voice search" : speech.isProcessing ? "Processing voice search" : "Start voice search"} title={speech.isListening ? "Stop recording" : speech.isProcessing ? "Processing speech" : "Start voice search"}>{speech.isProcessing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : speech.isListening ? <Square className="h-3.5 w-3.5 fill-current" /> : <Mic className="h-4 w-4" />}</Button>}</div>
        {speech.isListening && <p role="status" aria-live="polite" className="mb-3 flex items-center gap-2 text-xs text-primary"><span className="h-2 w-2 animate-pulse rounded-full bg-primary" />Listening — tap Stop to finish</p>}
        {speech.isProcessing && <p role="status" aria-live="polite" className="mb-3 flex items-center gap-2 text-xs text-primary"><LoaderCircle className="h-4 w-4 animate-spin" />Processing speech…</p>}
        <label className="sr-only" htmlFor="search-section">Filter by section</label>
        <select id="search-section" value={section} onChange={(event) => setSection(event.target.value as Section)} className="mb-6 h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
          <option value="all">All sections</option>
          <option value="notes">Notes</option>
          <option value="tasks">Tasks</option>
          <option value="habits">Habits</option>
          <option value="diary">Diary</option>
          <option value="journal">Journal</option>
        </select>

        <p className="text-xs text-muted-foreground mb-4">{results.length} result{results.length === 1 ? "" : "s"} · Search happens on this device.</p>
        {results.length === 0 ? (
          <Card className="glass p-8 text-center text-sm text-muted-foreground">
            {query.trim() ? "No matching items. Try another word or section." : "Start typing to search your saved content."}
          </Card>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => {
              const Icon = SECTION_ICONS[group.key];
              return (
                <section key={group.key} aria-label={SECTION_LABELS[group.key]}>
                  <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{SECTION_LABELS[group.key]} ({group.items.length})</h2>
                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <button key={`${item.section}-${item.id}`} type="button" onClick={() => navigate(item.href)} className="w-full text-left">
                        <Card className="glass p-4 transition-colors hover:border-primary/50">
                          <div className="flex items-start gap-3">
                            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium">{item.title}</span>
                                {item.category && <Badge variant="secondary">{item.category}</Badge>}
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground line-clamp-3 whitespace-pre-wrap">{item.excerpt}</p>
                              <p className="mt-2 text-[11px] text-muted-foreground">{new Date(item.updatedAt).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </Card>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};

export default Search;
