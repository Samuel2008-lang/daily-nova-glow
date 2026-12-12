import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useAdMob } from "@/hooks/use-admob";

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen = ({ onComplete }: SplashScreenProps) => {
  const [phase, setPhase] = useState<'logo' | 'text' | 'fade'>('logo');
  const { showAppOpenAd, isNative } = useAdMob();

  useEffect(() => {
    // Show app open ad in native environment
    if (isNative) {
      showAppOpenAd();
    }
  }, [isNative, showAppOpenAd]);

  useEffect(() => {
    const timer1 = setTimeout(() => setPhase('text'), 800);
    const timer2 = setTimeout(() => setPhase('fade'), 2200);
    const timer3 = setTimeout(onComplete, 2800);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [onComplete]);

  return (
    <div 
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-background transition-opacity duration-500 ${
        phase === 'fade' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Logo */}
      <div className={`relative z-10 flex flex-col items-center transition-all duration-700 ${
        phase === 'logo' ? 'scale-50 opacity-0' : 'scale-100 opacity-100'
      }`}>
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary via-secondary to-accent flex items-center justify-center animate-pulse-glow">
            <Sparkles className="w-12 h-12 text-background" />
          </div>
        </div>

        <h1 className={`text-5xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent transition-all duration-500 ${
          phase === 'text' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}>
          Daily Nova
        </h1>
        
        <p className={`mt-3 text-lg text-muted-foreground transition-all duration-500 delay-200 ${
          phase === 'text' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}>
          Your personal productivity companion
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;