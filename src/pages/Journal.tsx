import {useEffect, useState, useRef} from "react";
import { MessageSquare, Mic, Square, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { storage, JournalEntry } from "@/lib/storage";
import { useToast } from "@/hooks/use-toast";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { JournalNotificationBell } from "@/components/JournalNotificationBell";
import { haptics } from "@/lib/haptics";
import { ensureTagExists } from "@/lib/tags";
import { insertSpeechAtRange } from "@/lib/speech-insertion";
import { nddContentStore } from "@/lib/ndd/content-adapter";

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const Journal = ({ nddSandbox = false }: { nddSandbox?: boolean }) => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentEntry, setCurrentEntry] = useState("");
  const [currentTag, setCurrentTag] = useState("");
  const [viewMode, setViewMode] = useState<"closed" | "write" | "read">("closed");
  const { toast } = useToast();

  const journalEditorRef = useRef<HTMLTextAreaElement>(null);
  const journalTagRef = useRef<HTMLInputElement>(null);
  const journalSpeechTargetRef = useRef<"entry" | "tag">("entry");
  const capturedJournalSpeechTargetRef = useRef<typeof journalSpeechTargetRef.current | null>(null);
  const getJournalSpeechTarget = () => (capturedJournalSpeechTargetRef.current ?? journalSpeechTargetRef.current) === "tag" ? currentTag : currentEntry;
  const getJournalSpeechRange = () => {
    const target = capturedJournalSpeechTargetRef.current ?? journalSpeechTargetRef.current;
    const editor = target === "tag" ? journalTagRef.current : journalEditorRef.current;
    const length = getJournalSpeechTarget().length;
    return { start: editor?.selectionStart ?? length, end: editor?.selectionEnd ?? length };
  };
  const applyJournalSpeech = (transcript: string, range: { start: number; end: number }, initialText: string) => {
    const value = insertSpeechAtRange(initialText, transcript, range);
    if ((capturedJournalSpeechTargetRef.current ?? journalSpeechTargetRef.current) === "tag") setCurrentTag(value);
    else setCurrentEntry(value);
  };
  const { isListening, isProcessing, isSupported, startListening, stopListening, learnCorrections } = useSpeechRecognition({
    onResult: (transcript) => setCurrentEntry((prev) => (prev ? prev + " " + transcript : transcript)),
    getCurrentText: getJournalSpeechTarget,
    getInsertionRange: getJournalSpeechRange,
    onResultAtRange: applyJournalSpeech,
    onInterimResult: applyJournalSpeech,
  });

  const startJournalSpeech = () => {
    capturedJournalSpeechTargetRef.current = journalSpeechTargetRef.current;
    void startListening(true, "journal");
  };
  useEffect(() => setEntries(nddSandbox ? nddContentStore.getJournalEntries() : storage.getJournalEntries()), [nddSandbox]);

  const persistEntries = (items: JournalEntry[]) => {
    if (nddSandbox) nddContentStore.saveJournalEntries(items);
    else storage.saveJournalEntries(items);
  };

  useEffect(() => {
    const entryId = new URLSearchParams(window.location.search).get("entry");
    if (!entryId) return;
    const entry = entries.find((item) => item.id === entryId);
    if (entry) {
      setCurrentDate(new Date(entry.createdAt));
      setViewMode("read");
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [entries]);

  useEffect(() => {
    const entry = entries.find((e) => sameDay(new Date(e.createdAt), currentDate));
    setCurrentEntry(entry?.content || "");
    setCurrentTag(entry?.category || "");
  }, [currentDate, entries]);

  const saveEntry = () => {
    if (!currentEntry.trim()) return;
    if (!nddSandbox) { void learnCorrections(currentEntry); haptics.success(); }
    const existing = entries.find((e) => sameDay(new Date(e.createdAt), currentDate));
    const now = new Date().toISOString();
    const updated = existing
      ? entries.map((e) => e.id === existing.id ? { ...e, content: currentEntry, category: currentTag.trim() || undefined, updatedAt: now } : e)
      : [...entries, { id: Date.now().toString(), content: currentEntry, category: currentTag.trim() || undefined, createdAt: currentDate.toISOString(), updatedAt: now }];
    if (currentTag.trim() && !nddSandbox) ensureTagExists(currentTag);
    setEntries(updated);
    persistEntries(updated);
    toast({ title: "Entry saved", description: "Your journal entry has been saved." });
  };

  const isToday = sameDay(currentDate, new Date());
  const moveDay = (days: number) => setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
  const handleVoiceClick = () => (isListening ? stopListening() : startJournalSpeech());

  if (viewMode === "read") {
    const entry = entries.find((e) => sameDay(new Date(e.createdAt), currentDate));
    return (
      <div className="container mx-auto px-4 py-8 md:pt-24 pb-24 md:pb-8">
        <div className="max-w-4xl mx-auto animate-fade-in">
          <Card className="glass glow-purple p-6">
            <div className="flex items-center justify-between mb-6 gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <MessageSquare className="w-5 h-5 text-secondary shrink-0" />
                <h2 className="text-2xl font-bold text-secondary truncate">{currentDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</h2>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button onClick={() => setViewMode("write")} variant="outline">Edit</Button>
                <Button onClick={() => setViewMode("closed")} variant="secondary">Close</Button>
              </div>
            </div>
            {entry?.category && <p className="mb-3 text-xs text-secondary">Tag: {entry.category}</p>}
            <p className="whitespace-pre-wrap text-foreground">{entry?.content || "No entry for this date."}</p>
          </Card>
        </div>
      </div>
    );
  }

  if (viewMode === "write") {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col bg-background animate-fade-in">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border/30 shrink-0">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => moveDay(-1)} className="hover:text-secondary"><span className="sr-only">Previous day</span>‹</Button>
            <h1 className="text-base font-semibold text-secondary">{currentDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</h1>
            <Button variant="ghost" size="icon" onClick={() => moveDay(1)} disabled={isToday} className="hover:text-secondary"><span className="sr-only">Next day</span>›</Button>
          </div>
        </div>
        <div className="flex-1 flex flex-col px-4 pt-4 pb-2 overflow-hidden">
          <Input ref={journalTagRef} onFocus={() => { journalSpeechTargetRef.current = "tag"; }} aria-label="Journal tag" placeholder="Optional tag (e.g. Ideas, Goals, Learning)" value={currentTag} onChange={(e) => setCurrentTag(e.target.value)} className="mb-3 bg-background/50" />
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Start writing</h2>
            {isSupported && <Button size="icon" variant="ghost" disabled={isProcessing} onClick={handleVoiceClick} className={isListening ? "animate-pulse-glow text-secondary" : "text-muted-foreground hover:text-secondary"} aria-label={isListening ? "Stop voice input" : isProcessing ? "Processing voice input" : "Start voice input"} title={isListening ? "Stop recording" : isProcessing ? "Processing speech" : "Start voice input"}>
              {isProcessing ? <LoaderCircle className="w-5 h-5 animate-spin" /> : isListening ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-5 h-5" />}
            </Button>}
          </div>
          {isListening && <div role="status" aria-live="polite" className="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary"><span className="h-2 w-2 animate-pulse rounded-full bg-primary" />Recording — tap Stop to finish</div>}
          {isProcessing && <div role="status" aria-live="polite" className="mb-2 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-xs text-primary"><LoaderCircle className="h-4 w-4 animate-spin" />Processing speech…</div>}
          <Textarea ref={journalEditorRef} onFocus={() => { journalSpeechTargetRef.current = "entry"; }} aria-label="Journal entry" placeholder="What's on your mind? Write freely..." value={currentEntry} onChange={(e) => setCurrentEntry(e.target.value)} className="flex-1 resize-none bg-transparent border-0 px-0 text-base leading-relaxed" />
          <div className="flex items-center justify-between text-xs text-muted-foreground mt-2 shrink-0">
            <span>{currentEntry.length} characters</span>
            {isListening && <span className="text-secondary font-medium">Recording… tap mic to stop</span>}
          </div>
        </div>
        <div className="flex gap-2 px-4 pt-3 pb-6 border-t border-border/30 bg-background/95 backdrop-blur-sm shrink-0" style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}>
          <Button variant="outline" onClick={() => setViewMode("closed")} className="flex-1">Cancel</Button>
          <Button onClick={() => { saveEntry(); setViewMode("closed"); }} disabled={!currentEntry.trim()} className="flex-1 glow-purple">Save Entry</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 md:pt-24 pb-24 md:pb-8">
      <div className="max-w-4xl mx-auto animate-fade-in">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-secondary">Journal</h1>
          {!nddSandbox && <JournalNotificationBell />}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="glass p-6">
            <h3 className="text-lg font-semibold text-secondary mb-4">Quick Access</h3>
            <div className="flex flex-col gap-3">
              <Popover>
                <PopoverTrigger asChild><Button variant="outline" className="w-full"><MessageSquare className="w-4 h-4 mr-2" />Select date</Button></PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={currentDate} onSelect={(d) => { if (!d || d > new Date()) return; setCurrentDate(d); setViewMode("read"); }} disabled={(date) => date > new Date()} modifiers={{ hasEntry: entries.map((e) => new Date(e.createdAt)) }} modifiersClassNames={{ hasEntry: "bg-secondary/30 text-secondary font-bold" }} className="p-3 pointer-events-auto" initialFocus />
                </PopoverContent>
              </Popover>
              <Button variant="secondary" className="w-full" onClick={() => { setCurrentDate(new Date()); setViewMode("write"); }}>Open today</Button>
            </div>
          </Card>
          <Card className="glass p-6">
            <h3 className="text-lg font-semibold text-secondary mb-4">Journal Stats</h3>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><p className="text-3xl font-bold text-secondary">{entries.length}</p><p className="text-sm text-muted-foreground">Total Entries</p></div>
              <div><p data-testid="journal-word-count" className="text-3xl font-bold text-secondary">{entries.reduce((acc, e) => acc + e.content.split(/\s+/).filter(Boolean).length, 0)}</p><p className="text-sm text-muted-foreground">Words Written</p></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Journal;