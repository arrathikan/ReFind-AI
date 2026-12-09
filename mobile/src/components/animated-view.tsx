import type { ViewProps } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

export function FadeInView(props: ViewProps) {
  return <Animated.View {...props} entering={FadeIn} />;
}
