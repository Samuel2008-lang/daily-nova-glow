import { useState } from "react";
import LockScreen from "./LockScreen";
import { hasStoredPin } from "@/lib/pin-security";

const unlockedGateKeys = new Set<string>();

interface PinGateProps {
  /** "dailynova_diary_lock" or "dailynova_journal_lock" — toggle that enables this gate */
  storageKey: string;
  /** Optional per-area PIN key (e.g. "dailynova_diary_pin"). Falls back to the app PIN. */
  pinKey?: string;
  /** Lock screen title (e.g. "Unlock Diary") */
  title?: string;
  children: React.ReactNode;
}

/**
 * PinGate: gates content behind a PIN.
 * Unlocked state exists only in this page's memory: route changes stay unlocked,
 * while a refresh starts locked again and browser storage cannot bypass the gate.
 */
const PinGate = ({ storageKey, pinKey, title, children }: PinGateProps) => {
  const [unlocked, setUnlocked] = useState(() => unlockedGateKeys.has(storageKey));

  const hasAreaPin = pinKey && hasStoredPin(pinKey);
  const hasAppPin = hasStoredPin("dailynova_app_pin");
  const isLockActive =
    localStorage.getItem(storageKey) === "true" &&
    (hasAreaPin || (localStorage.getItem("dailynova_lock_enabled") === "true" && hasAppPin));

  if (isLockActive && !unlocked) {
    return (
      <LockScreen
        onUnlock={() => {
          unlockedGateKeys.add(storageKey);
          setUnlocked(true);
        }}
        pinKey={pinKey}
        title={title}
      />
    );
  }

  return <>{children}</>;
};

export default PinGate;
