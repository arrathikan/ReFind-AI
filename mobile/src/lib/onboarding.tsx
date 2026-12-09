import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type PropsWithChildren, useContext, useEffect, useState } from "react";

export const ONBOARDING_KEY = "refind.onboarding.v1";
type Progress = "loading" | "new" | "complete";
type OnboardingState = { progress: Progress; complete: () => Promise<void> };
const OnboardingContext = createContext<OnboardingState | null>(null);

export function OnboardingProvider({ children }: PropsWithChildren) {
  const [progress, setProgress] = useState<Progress>("loading");
  useEffect(() => {
    let mounted = true;

    function apply(next: Progress) {
      if (mounted) setProgress((value) => value === "loading" ? next : value);
    }

    void AsyncStorage.getItem(ONBOARDING_KEY)
      .then((value) => apply(value === "1" ? "complete" : "new"), () => apply("new"));
    return () => { mounted = false; };
  }, []);

  async function complete() {
    try {
      await AsyncStorage.setItem(ONBOARDING_KEY, "1");
    } catch {
      // Navigation remains usable when preference storage is temporarily unavailable.
    }
    setProgress("complete");
  }

  return <OnboardingContext value={{ progress, complete }}>{children}</OnboardingContext>;
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error("OnboardingProvider is required.");
  return context;
}
