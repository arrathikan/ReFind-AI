import { Redirect } from "expo-router";
import { Loading, Page } from "@/components/ui";
import { HomeScreen } from "@/features/home";
import { useOnboarding } from "@/lib/onboarding";

export default function HomeRoute() {
  const { progress } = useOnboarding();
  if (progress === "new") return <Redirect href="/onboarding" />;
  if (progress === "loading") {
    return <Page safeTop tabScreen><Loading label="Opening ReFind AI…" /></Page>;
  }
  return <HomeScreen />;
}
