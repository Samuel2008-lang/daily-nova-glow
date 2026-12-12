import { afterAll, afterEach, describe, expect, it } from "bun:test";
import { hasStoredPin, savePin, verifyPin } from "./pin-security";

const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const values = new Map<string, string>();
let blockPinWrite = false;
const mockLocalStorage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => {
    if (blockPinWrite && key.endsWith("_pin")) throw new Error("Storage is full.");
    values.set(key, String(value));
  },
  removeItem: (key: string) => values.delete(key),
  clear: () => values.clear(),
};

Object.defineProperty(globalThis, "localStorage", { configurable: true, value: mockLocalStorage });

afterEach(() => {
  values.clear();
  blockPinWrite = false;
});
afterAll(() => {
  if (originalLocalStorage) Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});


describe("PIN security", () => {
  it("stores a salted digest instead of the four-digit PIN", async () => {
    await savePin("dailynova_app_pin", "2468");
    const stored = mockLocalStorage.getItem("dailynova_app_pin");

    expect(stored).not.toContain("2468");
    expect(stored).toMatch(/^pbkdf2-sha256\$600000\$/);
    expect(await verifyPin("dailynova_app_pin", "2468")).toBe(true);
    expect(await verifyPin("dailynova_app_pin", "1357")).toBe(false);
  });

  it("upgrades an existing plaintext PIN after a correct entry", async () => {
    mockLocalStorage.setItem("dailynova_app_pin", "1234");

    expect(await verifyPin("dailynova_app_pin", "1234")).toBe(true);
    expect(mockLocalStorage.getItem("dailynova_app_pin")).toMatch(/^pbkdf2-sha256\$600000\$/);
  });

  it("still accepts a correct legacy PIN if storage cannot save its upgraded verifier", async () => {
    mockLocalStorage.setItem("dailynova_app_pin", "1234");
    blockPinWrite = true;

    expect(await verifyPin("dailynova_app_pin", "1234")).toBe(true);
    expect(mockLocalStorage.getItem("dailynova_app_pin")).toBe("1234");

    blockPinWrite = false;
    expect(await verifyPin("dailynova_app_pin", "1234")).toBe(true);
    expect(mockLocalStorage.getItem("dailynova_app_pin")).toMatch(/^pbkdf2-sha256\$600000\$/);
  });

  it("uses the app PIN when an area has no separate PIN", async () => {
    await savePin("dailynova_app_pin", "5082");

    expect(hasStoredPin("dailynova_app_pin")).toBe(true);
    expect(await verifyPin("dailynova_diary_pin", "5082")).toBe(true);
  });

  it("rejects PINs that are not four digits", async () => {
    await expect(savePin("dailynova_app_pin", "12ab")).rejects.toThrow("PIN must contain four digits.");
    expect(await verifyPin("dailynova_app_pin", "12345")).toBe(false);
  });
});