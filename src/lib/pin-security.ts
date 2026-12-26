const APP_PIN_KEY = "dailynova_app_pin";
const PIN_FORMAT = "pbkdf2-sha256";
const PIN_ITERATIONS = 600_000;
const PIN_LENGTH = 4;
const FAILED_ATTEMPTS_KEY = "dailynova_pin_failed_attempts";
const LOCKED_UNTIL_KEY = "dailynova_pin_locked_until";
const encoder = new TextEncoder();

interface PinRecord {
  salt: Uint8Array;
  digest: string;
}

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const hexToBytes = (hex: string): Uint8Array | null => {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) return null;
  return new Uint8Array(hex.match(/.{2}/g)?.map((part) => Number.parseInt(part, 16)) ?? []);
};


const parsePinRecord = (value: string): PinRecord | null => {
  const [format, iterationsText, saltText, digestText, extra] = value.split("$");
  if (format !== PIN_FORMAT || iterationsText !== String(PIN_ITERATIONS) || extra !== undefined) return null;
  const salt = hexToBytes(saltText ?? "");
  const digest = hexToBytes(digestText ?? "");
  if (!salt || salt.length !== 16 || !digest || digest.length !== 32) return null;
  return { salt, digest: bytesToHex(digest) };
};

const derivePinDigest = async (pin: string, salt: Uint8Array): Promise<string> => {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) throw new Error("Secure PIN verification is unavailable on this device.");

  const saltBuffer = new ArrayBuffer(salt.length);
  new Uint8Array(saltBuffer).set(salt);
  const key = await cryptoApi.subtle.importKey("raw", encoder.encode(pin), "PBKDF2", false, ["deriveBits"]);
  const bits = await cryptoApi.subtle.deriveBits(
    { name: "PBKDF2", salt: new Uint8Array(saltBuffer), iterations: PIN_ITERATIONS, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
};

const getCrypto = (): Crypto => {
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure PIN storage is unavailable on this device.");
  return globalThis.crypto;
};

export const getPinLockoutRemainingMs = (now = Date.now()): number => {
  try {
    const lockedUntil = Number.parseInt(localStorage.getItem(LOCKED_UNTIL_KEY) || "0", 10);
    return Number.isFinite(lockedUntil) ? Math.max(0, lockedUntil - now) : 0;
  } catch {
    return 0;
  }
};

export const recordFailedPinAttempt = (now = Date.now()): number => {
  try {
    const previous = Number.parseInt(localStorage.getItem(FAILED_ATTEMPTS_KEY) || "0", 10);
    const attempts = (Number.isFinite(previous) ? previous : 0) + 1;
    localStorage.setItem(FAILED_ATTEMPTS_KEY, String(attempts));
    if (attempts >= 5 && attempts % 5 === 0) {
      const lockMinutes = attempts >= 20 ? 15 : attempts >= 15 ? 5 : attempts >= 10 ? 2 : 0.5;
      const lockedUntil = now + lockMinutes * 60_000;
      localStorage.setItem(LOCKED_UNTIL_KEY, String(lockedUntil));
      return lockedUntil - now;
    }
  } catch {
    // PIN verification remains available if attempt tracking cannot be persisted.
  }
  return getPinLockoutRemainingMs(now);
};

export const clearPinLockout = (): void => {
  try {
    localStorage.removeItem(FAILED_ATTEMPTS_KEY);
    localStorage.removeItem(LOCKED_UNTIL_KEY);
  } catch {
    // A successful PIN check should not fail just because the counter cannot clear.
  }
};

export const hasStoredPin = (key: string): boolean => {
  try {
    return Boolean(localStorage.getItem(key));
  } catch {
    return false;
  }
};

export const savePin = async (key: string, pin: string): Promise<void> => {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) throw new Error("PIN must contain four digits.");
  const salt = getCrypto().getRandomValues(new Uint8Array(16));
  const digest = await derivePinDigest(pin, salt);
  localStorage.setItem(key, [PIN_FORMAT, String(PIN_ITERATIONS), bytesToHex(salt), digest].join("$"));
  clearPinLockout();
};

export const verifyPin = async (pinKey: string, enteredPin: string): Promise<boolean> => {
  if (getPinLockoutRemainingMs() > 0) return false;
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(enteredPin)) return false;

  const storedValue = localStorage.getItem(pinKey);
  const storageKey = storedValue ? pinKey : APP_PIN_KEY;
  const selectedValue = storedValue || localStorage.getItem(APP_PIN_KEY);
  if (!selectedValue) return false;

  const record = parsePinRecord(selectedValue);
  if (record) {
    const valid = (await derivePinDigest(enteredPin, record.salt)) === record.digest;
    if (valid) clearPinLockout();
    else recordFailedPinAttempt();
    return valid;
  }

  // Upgrade previously saved four-digit PINs the first time they are entered correctly.
  if (/^\d{4}$/.test(selectedValue) && selectedValue === enteredPin) {
    try {
      await savePin(storageKey, enteredPin);
    } catch {
      // A verified legacy PIN remains usable if storage cannot fit the upgraded record.
    }
    clearPinLockout();
    return true;
  }
  recordFailedPinAttempt();
  return false;
};