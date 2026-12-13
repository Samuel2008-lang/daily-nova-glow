import { useState, useEffect, useCallback } from "react";
import { Lock, Delete, Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { biometricService } from "@/lib/biometric";
import { haptics } from "@/lib/haptics";
import { getPinLockoutRemainingMs, verifyPin } from "@/lib/pin-security";

interface LockScreenProps {
  onUnlock: () => void;
  pinKey?: string;     // localStorage key holding the PIN verifier (defaults to app PIN)
  title?: string;      // optional custom title (e.g. "Unlock Diary")
}

const LockScreen = ({ onUnlock, pinKey = "dailynova_app_pin", title = "Enter PIN" }: LockScreenProps) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [lockoutRemaining, setLockoutRemaining] = useState(() => getPinLockoutRemainingMs());
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const biometricEnabled = localStorage.getItem("dailynova_biometric_enabled") === "true";

  useEffect(() => {
    const timer = window.setInterval(() => setLockoutRemaining(getPinLockoutRemainingMs()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleBiometric = useCallback(async () => {
    const success = await biometricService.authenticate();
    if (success) onUnlock();
  }, [onUnlock]);

  useEffect(() => {
    if (!biometricEnabled) return;
    let active = true;
    biometricService.isAvailable().then((result) => {
      if (!active) return;
      setBiometricAvailable(result.available);
      if (result.available) void handleBiometric();
    }).catch((error) => {
      console.error("Biometric availability check failed:", error);
      if (active) setBiometricAvailable(false);
    });
    return () => { active = false; };
  }, [biometricEnabled, handleBiometric]);

  const handleDigit = (digit: string) => {
    if (pin.length >= 4 || getPinLockoutRemainingMs() > 0) return;
    haptics.light();
    const newPin = pin + digit;
    setPin(newPin);
    setError(false);

    if (newPin.length === 4) {
      void verifyPin(pinKey, newPin).then((isValid) => {
        if (isValid) {
          haptics.success();
          // Let the 4th dot render & paint before unlocking, so the user sees it fill
          setTimeout(() => onUnlock(), 180);
          return;
        }
        haptics.error();
        setLockoutRemaining(getPinLockoutRemainingMs());
        setError(true);
        setTimeout(() => {
          setPin("");
          setError(false);
        }, 800);
      }).catch(() => {
        haptics.error();
        setLockoutRemaining(getPinLockoutRemainingMs());
        setError(true);
        setTimeout(() => {
          setPin("");
          setError(false);
        }, 800);
      });
    }
  };

  const handleDelete = () => {
    haptics.light();
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  const dots = Array.from({ length: 4 }, (_, i) => (
    <div
      key={i}
      className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
        i < pin.length
          ? error
            ? "bg-destructive border-destructive"
            : "bg-primary border-primary"
          : "border-muted-foreground/50"
      } ${error ? "animate-shake" : ""}`}
    />
  ));

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center">
      <div className="flex flex-col items-center gap-8">
        <Lock className="w-12 h-12 text-primary" />
        <h2 className="text-xl font-semibold text-foreground">{title}</h2>

        <div className="flex gap-4 mb-4">{dots}</div>

        {(error || lockoutRemaining > 0) && (
          <p className="text-destructive text-sm -mt-2" role="status">
            {lockoutRemaining > 0
              ? `Too many attempts. Try again in ${Math.ceil(lockoutRemaining / 1000)} seconds.`
              : "Wrong PIN"}
          </p>
        )}

        <div className="grid grid-cols-3 gap-4">
          {digits.map((d, i) => {
            if (d === "") return <div key={i} />;
            if (d === "del")
              return (
                <Button
                  key={i}
                  variant="ghost"
                  className="w-16 h-16 rounded-full text-muted-foreground"
                  onClick={handleDelete}
                  disabled={lockoutRemaining > 0}
                >
                  <Delete className="w-6 h-6" />
                </Button>
              );
            return (
              <button
                key={i}
                className="w-16 h-16 rounded-full text-xl font-semibold glass border border-border/50 text-foreground active:bg-primary active:text-primary-foreground active:scale-95 transition-transform duration-75"
                onClick={() => handleDigit(d)}
                disabled={lockoutRemaining > 0}
              >
                {d}
              </button>
            );
          })}
        </div>

        {biometricAvailable && biometricEnabled && (
          <Button
            variant="ghost"
            className="flex items-center gap-2 text-primary mt-4"
            onClick={handleBiometric}
          >
            <Fingerprint className="w-6 h-6" />
            Use Fingerprint
          </Button>
        )}
      </div>
    </div>
  );
};

export default LockScreen;
