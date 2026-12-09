import { BellRing, ShieldCheck, Sparkles } from "lucide-react-native";
import { Image, StyleSheet, View } from "react-native";
import { FadeInView } from "@/components/animated-view";
import { Brand } from "@/components/brand";
import { Action, Card, Copy, IconTile, Page } from "@/components/ui";
import { ReportActions } from "@/features/report-actions";
import { usePalette } from "@/theme/colors";

import artwork from "../../assets/recovery-hero.webp";

export function HomeScreen() {
  const { colors } = usePalette();
  return (
    <Page safeTop tabScreen>
      <Brand />
      <View style={styles.intro}>
        <Copy variant="eyebrow">Welcome to ReFind AI</Copy>
        <Copy variant="display" style={styles.title}>Lost or found something?</Copy>
        <Copy>Find what you lost or help someone get it back.</Copy>
      </View>
      <ReportActions />
      <FadeInView style={[styles.artwork, { backgroundColor: colors.panel, borderColor: colors.border }]}>
        <Image
          source={artwork}
          accessibilityLabel="Keys, a wallet, and an earbud case on a mint surface"
          accessible
          accessibilityRole="image"
          style={styles.image}
          resizeMode="cover"
        />
      </FadeInView>

      <View style={styles.features}>
        <Copy variant="heading">Built around recovery</Copy>
        <Card>
          <IconTile icon={Sparkles} />
          <Copy variant="title">Intelligent matching</Copy>
          <Copy>We plan to compare item descriptions, photos, and approximate locations to suggest potential matches.</Copy>
          <Action href="/matches" label="Explore AI Matches" variant="quiet" />
        </Card>
        <Card>
          <IconTile icon={BellRing} />
          <Copy variant="title">Updates about possible matches</Copy>
          <Copy>Opt-in notifications are planned so you can follow a potential match when you’re away.</Copy>
          <Action href="/notifications" label="View Notifications" variant="quiet" />
        </Card>
        <Card tinted>
          <IconTile icon={ShieldCheck} />
          <Copy variant="title">Private, verified recovery</Copy>
          <Copy>Owners will be able to share evidence privately, verify ownership, and arrange a handover.</Copy>
          <Action href="/privacy" label="Privacy Principles" variant="quiet" />
        </Card>
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 5 },
  title: { fontSize: 30, lineHeight: 36, letterSpacing: -1.15 },
  artwork: { aspectRatio: 2.4, borderRadius: 18, borderWidth: 1, overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  features: { gap: 12, paddingTop: 6 },
});
