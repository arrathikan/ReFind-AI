import { Link, type Href } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import type { ComponentProps, PropsWithChildren } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePalette } from "@/theme/colors";

export function Page({
  children, safeTop = false, tabScreen = false,
}: PropsWithChildren<{ safeTop?: boolean; tabScreen?: boolean }>) {
  const { colors } = usePalette();
  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={[...(safeTop ? ["top"] as const : []), "left", "right", ...(tabScreen ? [] : ["bottom"] as const)]}
    >
      <ScrollView contentContainerStyle={styles.scroll} contentInsetAdjustmentBehavior="never">
        <View style={styles.container}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

type CopyVariant = "eyebrow" | "display" | "heading" | "title" | "body" | "small";

export function Copy({ variant = "body", style, ...props }: TextProps & { variant?: CopyVariant }) {
  const { colors } = usePalette();
  const color = variant === "eyebrow" ? colors.teal :
    variant === "small" || variant === "body" ? colors.muted : colors.ink;
  return (
    <Text
      accessibilityRole={["display", "heading", "title"].includes(variant) ? "header" : undefined}
      style={[styles[variant], { color }, style]}
      {...props}
    />
  );
}

export function Card({ children, tinted = false }: PropsWithChildren<{ tinted?: boolean }>) {
  const { colors } = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: tinted ? colors.panel : colors.surface, borderColor: colors.border }]}>
      {children}
    </View>
  );
}

export function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  const { colors } = usePalette();
  return (
    <View style={[styles.tile, { backgroundColor: colors.panel }]}>
      <Icon size={21} strokeWidth={1.9} color={colors.teal} accessible={false} />
    </View>
  );
}

type ActionProps = {
  label: string;
  icon?: LucideIcon;
  variant?: "primary" | "outline" | "quiet";
  disabled?: boolean;
} & ({ href: Href; onPress?: never } | { href?: never; onPress: () => void });

type StyledPressableProps = Omit<ComponentProps<typeof Pressable>, "style"> & {
  pressableStyle: ComponentProps<typeof Pressable>["style"];
};

// Expo Router's Slot merges style as an object. Pass the callback directly to Pressable.
export function StyledPressable({ pressableStyle, ...props }: StyledPressableProps) {
  return <Pressable {...props} style={pressableStyle} />;
}

export function Action({ label, icon: Icon, variant = "primary", href, onPress, disabled }: ActionProps) {
  const { colors } = usePalette();
  const primary = variant === "primary";
  const color = primary ? colors.onPrimary : colors.teal;
  const action = (
    <StyledPressable
      accessibilityRole={href ? "link" : "button"}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      pressableStyle={({ pressed }) => [
        styles.action,
        {
          opacity: disabled ? 0.55 : pressed ? 0.76 : 1,
          backgroundColor: primary ? colors.primary : variant === "quiet" ? "transparent" : colors.surface,
          borderColor: variant === "outline" ? colors.border : "transparent",
        },
      ]}
    >
      {Icon && <Icon size={19} strokeWidth={2} color={color} accessible={false} />}
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </StyledPressable>
  );
  return href ? <Link href={href} asChild>{action}</Link> : action;
}

export function Lead({ eyebrow, title, description }: { eyebrow?: string; title: string; description: string }) {
  return (
    <View style={styles.lead}>
      {eyebrow && <Copy variant="eyebrow">{eyebrow}</Copy>}
      <Copy variant="display">{title}</Copy>
      <Copy>{description}</Copy>
    </View>
  );
}

export function EmptyState({
  icon, title, description,
}: { icon: LucideIcon; title: string; description: string }) {
  return (
    <Card tinted>
      <IconTile icon={icon} />
      <Copy variant="title">{title}</Copy>
      <Copy>{description}</Copy>
    </Card>
  );
}

export function Loading({ label }: { label: string }) {
  const { colors } = usePalette();
  return (
    <View accessibilityLiveRegion="polite" style={styles.loading}>
      <ActivityIndicator color={colors.teal} />
      <Copy variant="small">{label}</Copy>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  container: { alignSelf: "center", width: "100%", maxWidth: 640, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, gap: 18 },
  lead: { gap: 8 },
  eyebrow: { fontSize: 13, lineHeight: 19, fontWeight: "800", letterSpacing: 1.1, textTransform: "uppercase" },
  display: { fontSize: 38, lineHeight: 41, fontWeight: "800", letterSpacing: -1.75 },
  heading: { fontSize: 24, lineHeight: 28, fontWeight: "800", letterSpacing: -0.65 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "800", letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  card: { padding: 17, gap: 9, borderRadius: 20, borderWidth: 1 },
  tile: { borderRadius: 13, alignItems: "center", justifyContent: "center", width: 42, height: 42 },
  action: { minHeight: 49, gap: 9, alignItems: "center", justifyContent: "center", flexDirection: "row", paddingHorizontal: 13, paddingVertical: 10, borderWidth: 1, borderRadius: 14 },
  actionLabel: { fontSize: 15, flexShrink: 1, fontWeight: "800", textAlign: "center" },
  loading: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
});
