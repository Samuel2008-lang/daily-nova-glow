import { useRef, useState } from "react";
import { AlertTriangle, Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { createFullBackup, parseFullBackup, previewFullBackup, restoreFullBackup, type BackupPreview, type DailyNovaBackup } from "@/lib/data-backup";
import { exportData } from "@/lib/data-export";
import { Input } from "@/components/ui/input";
import { decryptBackup, encryptBackup, readEncryptedBackup, MIN_BACKUP_PASSWORD_LENGTH, type EncryptedBackup } from "@/lib/backup-crypto";

type ConflictChoices = Record<string, "current" | "backup">;

const describeError = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";

export default function BackupRestore() {
  const { toast } = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<DailyNovaBackup | null>(null);
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [fileName, setFileName] = useState("");
  const [choices, setChoices] = useState<ConflictChoices>({});
  const [busy, setBusy] = useState<"create" | "preview" | "restore" | null>(null);

  const [askNewPassword, setAskNewPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [locked, setLocked] = useState<EncryptedBackup | null>(null);
  const [openPassword, setOpenPassword] = useState("");

  const clearNewPassword = () => { setAskNewPassword(false); setNewPassword(""); setRepeatPassword(""); };
  const passwordReady = newPassword.length >= MIN_BACKUP_PASSWORD_LENGTH && newPassword === repeatPassword;

  const createBackup = async () => {
    if (!passwordReady) return;
    setBusy("create");
    try {
      const data = await encryptBackup(JSON.stringify(await createFullBackup()), newPassword);
      await exportData(data, "json", `dailynova-full-backup-${new Date().toISOString().slice(0, 10)}`);
      clearNewPassword();
      toast({ title: "Full backup created", description: "Your backup is locked with your password." });
    } catch (error) {
      toast({ title: "Backup could not be created", description: describeError(error), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const showPreview = async (raw: string) => {
    const parsed = parseFullBackup(raw);
    const nextPreview = await previewFullBackup(parsed);
    setBackup(parsed);
    setPreview(nextPreview);
  };

  const unlockBackup = async () => {
    if (!locked || !openPassword) return;
    setBusy("preview");
    try {
      await showPreview(await decryptBackup(locked, openPassword));
      setLocked(null);
      setOpenPassword("");
    } catch (error) {
      toast({ title: "Backup could not be opened", description: describeError(error), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  const selectBackup = async (file?: File) => {
    if (!file) return;
    setBusy("preview");
    setBackup(null);
    setPreview(null);
    setChoices({});
    setLocked(null);
    setOpenPassword("");
    setFileName(file.name);
    try {
      const raw = await file.text();
      const encrypted = readEncryptedBackup(raw);
      if (encrypted) setLocked(encrypted);
      else await showPreview(raw); // Older, unencrypted backups still restore.
    } catch (error) {
      setFileName("");
      toast({ title: "Backup could not be opened", description: describeError(error), variant: "destructive" });
    } finally {
      setBusy(null);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const unresolvedCount = preview
    ? preview.conflicts.filter((conflict) => !choices[conflict.id]).length
    : 0;

  const restoreBackup = async () => {
    if (!backup || !preview || unresolvedCount > 0) return;
    setBusy("restore");
    try {
      const result = await restoreFullBackup(backup, choices);
      if (result.failures.length > 0) {
        toast({
          title: "Restore partly completed",
          description: `${result.addedKeys} storage entries and ${result.addedRecords} database records were restored. Some items need attention: ${result.failures.join("; ")}.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Backup restored",
          description: `${result.addedKeys} storage entries and ${result.addedRecords} database records were merged. Existing data was preserved unless you chose the backup version for a conflict.`,
        });
      }
      window.setTimeout(() => window.location.reload(), 1200);
    } catch (error) {
      toast({ title: "Restore could not be completed", description: describeError(error), variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-border/30 p-3">
      <div>
        <h3 className="text-sm font-semibold">Full Backup & Restore</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Create a complete structured backup, or merge one into this device. Your backup stays on your device until you choose where to save or select it.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Button type="button" variant="outline" className="justify-start gap-2" onClick={() => setAskNewPassword(true)} disabled={busy !== null}>
          <Download className="h-4 w-4" />
          {busy === "create" ? "Creating backup…" : "Create Full Backup"}
        </Button>
        <Button type="button" variant="outline" className="justify-start gap-2" onClick={() => fileInput.current?.click()} disabled={busy !== null}>
          <Upload className="h-4 w-4" />
          {busy === "preview" ? "Reading backup…" : "Restore from Backup"}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          aria-label="Choose a Daily Nova backup file"
          onChange={(event) => void selectBackup(event.target.files?.[0])}
        />
      </div>

      {askNewPassword && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void createBackup(); }}>
          <p className="text-xs text-muted-foreground">
            Choose a password of at least {MIN_BACKUP_PASSWORD_LENGTH} characters. If you forget it, this backup cannot be opened by anyone.
          </p>
          <Input type="password" autoComplete="new-password" aria-label="Backup password" placeholder="Password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          <Input type="password" autoComplete="new-password" aria-label="Repeat backup password" placeholder="Repeat password" value={repeatPassword} onChange={(event) => setRepeatPassword(event.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" disabled={!passwordReady || busy !== null}>Save locked backup</Button>
            <Button type="button" variant="ghost" onClick={clearNewPassword} disabled={busy !== null}>Cancel</Button>
          </div>
        </form>
      )}

      {locked && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void unlockBackup(); }}>
          <p className="text-xs text-muted-foreground break-all">{fileName} is locked. Enter its password.</p>
          <Input type="password" autoComplete="current-password" aria-label="Password for this backup" placeholder="Password" value={openPassword} onChange={(event) => setOpenPassword(event.target.value)} />
          <div className="flex gap-2">
            <Button type="submit" disabled={!openPassword || busy !== null}>Unlock</Button>
            <Button type="button" variant="ghost" onClick={() => { setLocked(null); setOpenPassword(""); setFileName(""); }} disabled={busy !== null}>Cancel</Button>
          </div>
        </form>
      )}

      {preview && backup && (
        <Card className="space-y-3 border border-border/40 bg-background/50 p-3">
          <div>
            <p className="text-sm font-medium">Backup preview</p>
            <p className="text-xs text-muted-foreground break-all">{fileName} · Created {new Date(backup.createdAt).toLocaleString()}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-md bg-muted/40 p-2"><strong>{preview.newKeys}</strong><p className="text-muted-foreground">New settings/data keys</p></div>
            <div className="rounded-md bg-muted/40 p-2"><strong>{preview.newRecords}</strong><p className="text-muted-foreground">New records</p></div>
            <div className="rounded-md bg-muted/40 p-2"><strong>{preview.duplicates}</strong><p className="text-muted-foreground">Duplicates skipped</p></div>
            <div className="rounded-md bg-muted/40 p-2"><strong>{preview.settingsKept}</strong><p className="text-muted-foreground">Existing settings kept</p></div>
          </div>

          {backup.notes.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
              {backup.notes.map((note, index) => <li key={index}>{note}</li>)}
            </ul>
          )}

          {preview.conflicts.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-start gap-2 text-sm">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <p>Some records have the same ID but different content. Review both versions and choose which one to keep before restoring.</p>
              </div>
              {preview.conflicts.map((conflict) => (
                <div key={conflict.id} className="space-y-2 rounded-md border border-border/40 p-2">
                  <p className="text-xs font-semibold">{conflict.location} · {conflict.recordKey}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="mb-1 text-xs font-medium">Current device version</p>
                      <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded bg-muted/40 p-2 text-[10px]">{JSON.stringify(conflict.current, null, 2)}</pre>
                    </div>
                    <div className="min-w-0">
                      <p className="mb-1 text-xs font-medium">Backup version</p>
                      <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded bg-muted/40 p-2 text-[10px]">{JSON.stringify(conflict.incoming, null, 2)}</pre>
                    </div>
                  </div>
                  <label className="block text-xs font-medium" htmlFor={`backup-conflict-${conflict.id}`}>Which version should Daily Nova keep?</label>
                  <select
                    id={`backup-conflict-${conflict.id}`}
                    className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
                    value={choices[conflict.id] || ""}
                    onChange={(event) => {
                      const value = event.target.value;
                      setChoices((current) => {
                        const next = { ...current };
                        if (value === "current" || value === "backup") next[conflict.id] = value;
                        else delete next[conflict.id];
                        return next;
                      });
                    }}
                  >
                    <option value="">Choose a version…</option>
                    <option value="current">Keep current device version</option>
                    <option value="backup">Use backup version</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            {unresolvedCount > 0
              ? `Choose a version for all ${unresolvedCount} remaining conflict(s) to continue.`
              : "Ready to merge. Existing data is kept by default; exact duplicates are skipped."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={restoreBackup} disabled={busy !== null || unresolvedCount > 0}>
              {busy === "restore" ? "Restoring…" : "Restore & Merge"}
            </Button>
            <Button type="button" variant="ghost" onClick={() => { setBackup(null); setPreview(null); setFileName(""); setChoices({}); }} disabled={busy !== null}>
              Cancel
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
