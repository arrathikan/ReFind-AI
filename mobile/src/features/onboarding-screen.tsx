import { useRouter } from "expo-router";
import { ClipboardPenLine, HandHeart, MessageCircle, ScanSearch } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Brand } from "@/components/brand";
import { Action, Card, Copy, IconTile, Lead, Page } from "@/components/ui";
import { useOnboarding } from "@/lib/onboarding";

const steps = [
  { icon: ClipboardPenLine, title: "Report an item", text: "Describe your lost or found belongings." },
  { icon: ScanSearch, title: "Explore potential matches", text: "Intelligent matching will help surface similar items." },
  { icon: MessageCircle, title: "Communicate privately", text: "Arrange a recovery without posting contact details." },
  { icon: HandHeart, title: "Verify and recover", text: "Confirm ownership before arranging a handover." },
];

export function OnboardingScreen() {
  const router = useRouter();
  const { complete } = useOnboarding();
  const [saving, setSaving] = useState(false);

  async function finish() {
    setSaving(true);
    await complete();
    router.replace("/");
  }

  return (
    <Page safeTop>
      <View className="flex-row items-center justify-between">
        <Brand />
        <Action label="Skip" onPress={finish} disabled={saving} variant="quiet" />
      </View>
      <Lead title="Find what matters." description="The planned ReFind AI recovery process has four steps." />
      {steps.map(({ icon, title, text }) => (
        <Card key={title}>
          <View style={styles.step}>
            <IconTile icon={icon} />
            <View style={styles.text}>
              <Copy variant="title">{title}</Copy>
              <Copy variant="small">{text}</Copy>
            </View>
          </View>
        </Card>
      ))}
      <Action label="Get Started" onPress={finish} disabled={saving} />
    </Page>
  );
}

const styles = StyleSheet.create({
  step: { alignItems: "flex-start", flexDirection: "row", gap: 12 },
  text: { flex: 1, gap: 2 },
});
