import { BellRing, HandHeart, ScanSearch, ShieldCheck, Sparkles } from "lucide-react-native";
import { Image, StyleSheet, View } from "react-native";
import { FadeInView } from "@/components/animated-view";
import { Brand } from "@/components/brand";
import { Action, Card, Copy, IconTile, Lead, Page } from "@/components/ui";
import { usePalette } from "@/theme/colors";

import artwork from "../../assets/recovery-hero.webp";

export function HomeScreen() {
  const { colors } = usePalette();
  return (
    <Page safeTop tabScreen>
      <Brand />
      <Lead
        eyebrow="Welcome to ReFind AI"
        title={"Lost something?\nLet's find it."}
        description="A lost-and-found app in development, designed to reconnect people who lose things with people who find them."
      />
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

      <View style={styles.actions}>
        <Action href="/report/lost" label="Report Lost Item" icon={ScanSearch} />
        <Action href="/report/found" label="Report Found Item" icon={HandHeart} variant="outline" />
      </View>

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
  artwork: { aspectRatio: 1.8, borderRadius: 21, borderWidth: 1, overflow: "hidden" },
  image: { width: "100%", height: "100%" },
  actions: { gap: 9 },
  features: { gap: 12, paddingTop: 6 },
});
