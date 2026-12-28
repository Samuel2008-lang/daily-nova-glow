import { useState } from "react";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAdMob } from "@/hooks/use-admob";
import { useToast } from "@/hooks/use-toast";

interface RewardedAdButtonProps {
  onReward: () => void | Promise<void>;
  onUnavailable?: () => void;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export const RewardedAdButton = ({ onReward, onUnavailable, label = "Watch Ad for Reward", className, disabled = false }: RewardedAdButtonProps) => {
  const { showRewarded, isNative } = useAdMob();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleClick = async () => {
    if (!isNative) {
      toast({ title: "Rewarded ads unavailable", description: "Watch a completed ad in the native app to unlock a quote." });
      onUnavailable?.();
      return;
    }

    if (!navigator.onLine) {
      toast({
        title: "No internet connection",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await showRewarded();
      if (result === "rewarded") {
        // Do not acknowledge the reward until the feature has actually committed it.
        await onReward();
        toast({ title: "Reward unlocked!", description: "Your bonus quote is ready." });
      } else {
        // "dismissed" or "failed" — let the parent decide what to show.
        onUnavailable?.();
      }
    } catch (error) {
      console.error("Reward was granted but the app could not apply it:", error);
      toast({ title: "Reward could not be applied", description: "Please reopen Quote of the Day and try again.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button onClick={handleClick} disabled={isLoading || disabled} variant="outline" className={className}>
      {isLoading ? (
        <span className="flex items-center">
          <span className="animate-spin mr-2">⏳</span>
          Loading...
        </span>
      ) : (
        <>
          <Gift className="w-4 h-4 mr-2" />
          {label}
        </>
      )}
    </Button>
  );
};
