import { CircleHelp, MessageCircle, Settings, ShieldCheck, UserRound } from "lucide-react-native";
import { Action, Card, Copy, IconTile, Lead, Page } from "@/components/ui";
import { useMobileAuth } from "@/lib/auth-provider";

export default function ProfileScreen() {
  const auth = useMobileAuth();
  return (
    <Page safeTop tabScreen>
      <Lead title="Profile" description="Explore the app and manage your experience." />
      <Card tinted>
        <IconTile icon={UserRound} />
        <Copy variant="title">{auth.profile?.display_name ?? (auth.busy ? "Loading account…" : "Guest")}</Copy>
        {auth.message && <Copy accessibilityLiveRegion="polite">{auth.message}</Copy>}
        {auth.profile
          ? <Action label="Sign out" variant="outline" disabled={auth.busy} onPress={() => void auth.signOut()} />
          : !auth.busy && <Action href="/sign-in" label="Sign in or create account" />}
        {auth.message && !auth.busy && auth.availability === "available" &&
          <Action label="Check account again" variant="quiet" onPress={() => void auth.loadProfile()} />}
      </Card>
      <Action href="/messages" label="Messages" icon={MessageCircle} variant="outline" />
      <Action href="/settings" label="Settings" icon={Settings} variant="outline" />
      <Action href="/about" label="About ReFind AI" icon={CircleHelp} variant="outline" />
      <Action href="/privacy" label="Privacy Principles" icon={ShieldCheck} variant="outline" />
    </Page>
  );
}
