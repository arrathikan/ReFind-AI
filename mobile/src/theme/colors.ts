import { useColorScheme } from "react-native";

const light = {
  background: "#fcfdfa",
  surface: "#ffffff",
  panel: "#edf6f0",
  border: "#cedfd7",
  ink: "#142421",
  muted: "#47615b",
  teal: "#07534c",
  primary: "#07534c",
  onPrimary: "#ffffff",
};

const dark: typeof light = {
  background: "#11231f",
  surface: "#192e28",
  panel: "#213b32",
  border: "#45675b",
  ink: "#f1faf4",
  muted: "#b6cec3",
  teal: "#a8ebcd",
  primary: "#a8ebcd",
  onPrimary: "#113329",
};

export function usePalette() {
  const isDark = useColorScheme() === "dark";
  return { colors: isDark ? dark : light, isDark };
}
