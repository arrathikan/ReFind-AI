import { Link, type Href } from "expo-router";
import { ArrowRight, HandHeart, Search } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { usePalette } from "@/theme/colors";
import { reportActionColors } from "@/theme/report-actions";

const actions = {
  lost: {
    title: "I Lost an Item",
    description: "Find your missing belongings.",
    label: "Report Lost Item",
    href: "/report/lost" satisfies Href,
    Icon: Search,
  },
  found: {
    title: "I Found an Item",
    description: "Help return something to its owner.",
    label: "Report Found Item",
    href: "/report/found" satisfies Href,
    Icon: HandHeart,
  },
};

type ReportKind = keyof typeof actions;
const cardGap = 10;
const cardPadding = 14;
const cardTextWidth = 125;

function ReportActionCard({ kind, columns }: { kind: ReportKind; columns: boolean }) {
  const { isDark } = usePalette();
  const colors = reportActionColors[isDark ? "dark" : "light"];
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState(false);
  const { description, href, Icon, label, title } = actions[kind];
  const textColor = { color: colors.foreground };

  return (
    <View
      testID={`report-${kind}-surface`}
      style={[
        styles.surface,
        columns && styles.columnSurface,
        {
          backgroundColor: pressed ? colors.pressed : colors.background,
          borderColor: colors.border,
          outlineColor: colors.focus,
          outlineWidth: focused ? 3 : 0,
          outlineOffset: 2,
        },
      ]}
    >
      <Link href={href} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={label}
          accessibilityHint={description}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          style={styles.card}
        >
          <View style={[styles.summary, !columns && styles.horizontalSummary]}>
            <View style={[styles.icon, { backgroundColor: colors.iconBackground }]} accessible={false}>
              <Icon testID={`report-${kind}-icon`} size={36} strokeWidth={1.8} color={colors.icon} accessible={false} />
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, textColor]}>{title}</Text>
              <Text style={[styles.description, textColor]}>{description}</Text>
            </View>
          </View>
          <View style={styles.cta}>
            <Text style={[styles.label, textColor]}>{label}</Text>
            <ArrowRight size={17} strokeWidth={2} color={colors.foreground} accessible={false} />
          </View>
        </Pressable>
      </Link>
    </View>
  );
}

export function ReportActions() {
  const { fontScale } = useWindowDimensions();
  const [availableWidth, setAvailableWidth] = useState(0);
  const minimumCardWidth = 2 * cardPadding + cardTextWidth * Math.max(1, fontScale);
  const columns = availableWidth >= 2 * minimumCardWidth + cardGap && fontScale <= 1.2;

  return (
    <View
      testID="report-actions"
      onLayout={({ nativeEvent }) => setAvailableWidth(nativeEvent.layout.width)}
      style={[styles.actions, columns && styles.columns]}
    >
      <ReportActionCard kind="lost" columns={columns} />
      <ReportActionCard kind="found" columns={columns} />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: cardGap, flexDirection: "column" },
  columns: { flexDirection: "row", alignItems: "stretch" },
  surface: { borderWidth: 1, borderRadius: 18, minWidth: 0 },
  columnSurface: { flexBasis: 0, flexGrow: 1, flexShrink: 1 },
  card: { flexGrow: 1, padding: cardPadding, gap: 11, justifyContent: "space-between" },
  summary: { gap: 9 },
  horizontalSummary: { flexDirection: "row", alignItems: "center" },
  copy: { gap: 3, flexShrink: 1, minWidth: 0 },
  icon: { width: 52, height: 52, borderRadius: 13, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  title: { fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  description: { fontSize: 14 },
  cta: { flexDirection: "row", gap: 5, alignItems: "center" },
  label: { fontSize: 13, fontWeight: "800", flexShrink: 1 },
});
