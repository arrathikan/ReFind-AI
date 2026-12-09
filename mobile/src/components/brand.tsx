import { Image, StyleSheet, View } from "react-native";
import { Copy } from "./ui";

import brandIcon from "../../assets/icon.png";

export function Brand() {
  return (
    <View style={styles.brand}>
      <Image source={brandIcon} style={styles.icon} accessible={false} />
      <Copy variant="title" accessibilityRole="text">ReFind AI</Copy>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: "center", flexDirection: "row", gap: 9 },
  icon: { width: 34, height: 34, borderRadius: 10 },
});
