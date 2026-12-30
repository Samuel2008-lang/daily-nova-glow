import { describe, expect, it } from "bun:test";
import { decryptBackup, encryptBackup, readEncryptedBackup } from "./backup-crypto";

describe("backup encryption", () => {
  it("restores the content with the right password only", async () => {
    const secret = JSON.stringify({ diary: "private entry ✓" });
    const locked = await encryptBackup(secret, "correct horse");
    const file = JSON.stringify(locked);
    expect(file).not.toContain("private entry");
    const parsed = readEncryptedBackup(file)!;
    expect(await decryptBackup(parsed, "correct horse")).toBe(secret);
    await expect(decryptBackup(parsed, "wrong password")).rejects.toThrow("Wrong password");
  });

  it("rejects short passwords and leaves old plain backups alone", async () => {
    await expect(encryptBackup("{}", "short")).rejects.toThrow("at least 8");
    expect(readEncryptedBackup('{"format":"daily-nova-full-backup"}')).toBeNull();
  });
});
