/** Password protection for backup files: PBKDF2-SHA256 key, AES-256-GCM content. */
export const ENCRYPTED_BACKUP_FORMAT = "daily-nova-encrypted-backup";
export const MIN_BACKUP_PASSWORD_LENGTH = 8;
const ITERATIONS = 600_000;

export interface EncryptedBackup {
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

const toBase64 = (bytes: Uint8Array) => {
  let binary = "";
  // Chunked so large backups (with images) do not overflow the call stack.
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const fromBase64 = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

const deriveKey = async (password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) => {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
};

export async function encryptBackup(plainText: string, password: string): Promise<EncryptedBackup> {
  if (password.length < MIN_BACKUP_PASSWORD_LENGTH) throw new Error(`Use a password of at least ${MIN_BACKUP_PASSWORD_LENGTH} characters.`);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, ITERATIONS);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plainText));
  return { format: ENCRYPTED_BACKUP_FORMAT, version: 1, iterations: ITERATIONS, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(data)) };
}

/** Returns null for files that are not encrypted backups (for example, older plain backups). */
export function readEncryptedBackup(raw: string): EncryptedBackup | null {
  try {
    const value = JSON.parse(raw) as Partial<EncryptedBackup> | null;
    if (value?.format !== ENCRYPTED_BACKUP_FORMAT) return null;
    return value as EncryptedBackup;
  } catch {
    return null;
  }
}

export async function decryptBackup(backup: EncryptedBackup, password: string): Promise<string> {
  if (backup.version !== 1 || !Number.isInteger(backup.iterations) || backup.iterations < 1 || backup.iterations > 2_000_000) {
    throw new Error("This encrypted backup is not supported by this app version.");
  }
  try {
    const key = await deriveKey(password, fromBase64(backup.salt), backup.iterations);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(backup.iv) }, key, fromBase64(backup.data));
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error("Wrong password, or the backup file is damaged.");
  }
}
