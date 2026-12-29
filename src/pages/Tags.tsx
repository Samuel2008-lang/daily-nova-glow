import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Tag as TagIcon, Plus, Trash2, FileText, CheckSquare, Target, BookOpen, BookMarked } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { haptics } from "@/lib/haptics";
import { storage } from "@/lib/storage";
import { getTags, saveTags } from "@/lib/tags";

type TagCounts = { notes: number; tasks: number; habits: number; diary: number; journal: number };

const Tags = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");
  const [active, setActive] = useState<string | null>(null);

  const notes = storage.getNotes();
  const tasks = storage.getTasks();
  const habits = storage.getHabits();
  const diary = storage.getDiaryEntries();
  const journal = storage.getJournalEntries();

  useEffect(() => {
    const used = [...notes, ...tasks, ...habits, ...diary, ...journal]
      .map((item) => (item as { category?: string }).category?.trim())
      .filter((category): category is string => !!category);
    const merged = Array.from(new Set([...getTags(), ...used])).sort((a, b) => a.localeCompare(b));
    setTags(merged);
    saveTags(merged);
    // Initial reconciliation only; item changes are saved by their own feature screens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, TagCounts> = {};
    for (const tag of tags) {
      map[tag] = {
        notes: notes.filter((item) => item.category === tag).length,
        tasks: tasks.filter((item) => item.category === tag).length,
        habits: habits.filter((item) => item.category === tag).length,
        diary: diary.filter((item) => item.category === tag).length,
        journal: journal.filter((item) => item.category === tag).length,
      };
    }
    return map;
  }, [tags, notes, tasks, habits, diary, journal]);

  const addTag = () => {
    const name = newTag.trim();
    if (!name) return;
    if (tags.some((tag) => tag.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      toast({ title: "Tag already exists" });
      return;
    }
    haptics.light();
    const next = [...tags, name].sort((a, b) => a.localeCompare(b));
    setTags(next);
    saveTags(next);
    setNewTag("");
  };

  const removeTag = (tag: string) => {
    const c = counts[tag];
    const total = c ? Object.values(c).reduce((sum, value) => sum + value, 0) : 0;
    if (total > 0 && !window.confirm(`Remove "${tag}" from ${total} saved item(s) and delete the tag? This cannot be undone.`)) return;

    if (total > 0) {
      storage.saveNotes(notes.map((item) => item.category === tag ? { ...item, category: undefined } : item));
      storage.saveTasks(tasks.map((item) => item.category === tag ? { ...item, category: undefined } : item));
      storage.saveHabits(habits.map((item) => item.category === tag ? { ...item, category: undefined } : item));
      storage.saveDiaryEntries(diary.map((item) => item.category === tag ? { ...item, category: undefined } : item));
      storage.saveJournalEntries(journal.map((item) => item.category === tag ? { ...item, category: undefined } : item));
    }

    const next = tags.filter((item) => item !== tag);
    setTags(next);
    saveTags(next);
    if (active === tag) setActive(null);
    toast({ title: "Tag removed", description: total > 0 ? `Removed from ${total} item(s).` : "The unused tag was deleted." });
    haptics.light();
  };

  const filteredNotes = active ? notes.filter((item) => item.category === active) : [];
  const filteredTasks = active ? tasks.filter((item) => item.category === active) : [];
  const filteredHabits = active ? habits.filter((item) => item.category === active) : [];
  const filteredDiary = active ? diary.filter((item) => item.category === active) : [];
  const filteredJournal = active ? journal.filter((item) => item.category === active) : [];
  const totalForActive = filteredNotes.length + filteredTasks.length + filteredHabits.length + filteredDiary.length + filteredJournal.length;

  return (
    <div className="container mx-auto px-4 py-8 md:pt-24 pb-28">
      <div className="max-w-2xl mx-auto animate-fade-in">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-3 mb-6">
          <TagIcon className="w-7 h-7 text-primary" />
          <h1 className="text-3xl font-bold text-primary">Tags</h1>
        </div>

        <Card className="glass p-4 mb-5">
          <div className="flex gap-2">
            <Input value={newTag} onChange={(event) => setNewTag(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addTag()} placeholder="New tag name…" className="bg-background/50" />
            <Button onClick={addTag} disabled={!newTag.trim()} className="gap-1 shrink-0"><Plus className="w-4 h-4" /> Add</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Tags organise Notes, Tasks, Habits, Diary and Journal entries.</p>
        </Card>

        {tags.length === 0 ? (
          <Card className="glass p-8 text-center text-muted-foreground text-sm">No tags yet. Create one above, then assign it to an item.</Card>
        ) : (
          <div className="space-y-2">
            {tags.map((tag) => {
              const c = counts[tag] || { notes: 0, tasks: 0, habits: 0, diary: 0, journal: 0 };
              const total = Object.values(c).reduce((sum, value) => sum + value, 0);
              const isActive = active === tag;
              return (
                <Card key={tag} className={`glass p-4 transition-colors ${isActive ? "border-primary/60" : ""}`}>
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" aria-expanded={isActive} onClick={() => setActive(isActive ? null : tag)} className="min-w-0 flex-1 text-left">
                      <p className="font-semibold truncate">{tag}</p>
                      <p className="text-xs text-muted-foreground">{total} item{total === 1 ? "" : "s"}</p>
                    </button>
                    <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                      <Badge variant="secondary" className="gap-1"><FileText className="w-3 h-3" />{c.notes}</Badge>
                      <Badge variant="secondary" className="gap-1"><CheckSquare className="w-3 h-3" />{c.tasks}</Badge>
                      <Badge variant="secondary" className="gap-1"><Target className="w-3 h-3" />{c.habits}</Badge>
                      <Badge variant="secondary" className="gap-1"><BookOpen className="w-3 h-3" />{c.diary}</Badge>
                      <Badge variant="secondary" className="gap-1"><BookMarked className="w-3 h-3" />{c.journal}</Badge>
                      <button aria-label={`Delete ${tag}`} onClick={() => removeTag(tag)} className="p-2 text-muted-foreground hover:text-destructive"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>

                  {isActive && (
                    <div className="mt-4 space-y-3 border-t border-border/40 pt-3">
                      {totalForActive === 0 && <p className="text-xs text-muted-foreground">Nothing uses this tag yet.</p>}
                      {filteredNotes.map((item) => <button key={item.id} onClick={() => navigate(`/notes?entry=${encodeURIComponent(item.id)}`)} className="w-full text-left text-sm flex items-center gap-2 hover:text-primary"><FileText className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{item.topic || item.content}</span></button>)}
                      {filteredTasks.map((item) => <button key={item.id} onClick={() => navigate(`/tasks?entry=${encodeURIComponent(item.id)}`)} className="w-full text-left text-sm flex items-center gap-2 hover:text-primary"><CheckSquare className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{item.memo || item.title}</span></button>)}
                      {filteredHabits.map((item) => <button key={item.id} onClick={() => navigate(`/habits?entry=${encodeURIComponent(item.id)}`)} className="w-full text-left text-sm flex items-center gap-2 hover:text-primary"><Target className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{item.name}</span></button>)}
                      {filteredDiary.map((item) => <button key={item.id} onClick={() => navigate(`/diary?entry=${encodeURIComponent(item.id)}`)} className="w-full text-left text-sm flex items-center gap-2 hover:text-primary"><BookOpen className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{item.date.slice(0, 10)} · {item.content}</span></button>)}
                      {filteredJournal.map((item) => <button key={item.id} onClick={() => navigate(`/journal?entry=${encodeURIComponent(item.id)}`)} className="w-full text-left text-sm flex items-center gap-2 hover:text-primary"><BookMarked className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{item.content}</span></button>)}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Tags;
