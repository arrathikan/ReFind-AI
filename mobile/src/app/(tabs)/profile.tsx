import { CircleHelp, MessageCircle, Settings, ShieldCheck, UserRound } from "lucide-react-native";
import { Action, Card, Copy, IconTile, Lead, Page } from "@/components/ui";

export default function ProfileScreen() {
  return (
    <Page safeTop tabScreen>
      <Lead title="Profile" description="Explore the app and manage your experience." />
      <Card tinted>
        <IconTile icon={UserRound} />
        <Copy variant="title">Guest</Copy>
        <Copy>Shared website and mobile accounts are planned.</Copy>
      </Card>
      <Action href="/messages" label="Messages" icon={MessageCircle} variant="outline" />
      <Action href="/settings" label="Settings" icon={Settings} variant="outline" />
      <Action href="/about" label="About ReFind AI" icon={CircleHelp} variant="outline" />
      <Action href="/privacy" label="Privacy Principles" icon={ShieldCheck} variant="outline" />
    </Page>
  );
}
