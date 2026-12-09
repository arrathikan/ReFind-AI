import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { Slot } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { cssInterop } from "nativewind";
import { Pressable, useColorScheme, useWindowDimensions } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TabLayout from "@/app/(tabs)/_layout";
import HomeRoute from "@/app/(tabs)/index";
import NotificationsScreen from "@/app/(tabs)/notifications";
import ProfileScreen from "@/app/(tabs)/profile";
import SearchScreen from "@/app/(tabs)/search";
import { Action } from "@/components/ui";
import { HomeScreen } from "@/features/home";
import { OnboardingScreen } from "@/features/onboarding-screen";
import { ReportScreen } from "@/features/report-screen";
import { ServiceCard } from "@/features/service-card";
import { ONBOARDING_KEY, OnboardingProvider } from "@/lib/onboarding";
import { getServiceStatus } from "@/lib/service-status";
import { reportActionColors } from "@/theme/report-actions";

// NativeWind skips built-in component registration under Jest.
cssInterop(Pressable, { className: "style" });

jest.mock("@/lib/service-status", () => ({ getServiceStatus: jest.fn() }));
jest.mock("@/components/animated-view", () => ({
  FadeInView: jest.requireActual("react-native").View,
}));
jest.mock("react-native/Libraries/Utilities/useColorScheme", () => ({
  __esModule: true,
  default: jest.fn(() => "light"),
}));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions", () => ({
  __esModule: true,
  default: jest.fn(jest.requireActual("react-native/Libraries/Utilities/useWindowDimensions").default),
}));

function NavigationRoot() {
  return <SafeAreaProvider><OnboardingProvider><Slot /></OnboardingProvider></SafeAreaProvider>;
}

const publicRoutes = {
  _layout: NavigationRoot,
  "(tabs)/_layout": TabLayout,
  "(tabs)/index": HomeRoute,
  "(tabs)/search": SearchScreen,
  "(tabs)/notifications": NotificationsScreen,
  "(tabs)/profile": ProfileScreen,
  onboarding: OnboardingScreen,
  "report/lost": () => <ReportScreen kind="lost" />,
  "report/found": () => <ReportScreen kind="found" />,
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.mocked(useColorScheme).mockReturnValue("light");
  jest.mocked(useWindowDimensions).mockImplementation(
    jest.requireActual("react-native/Libraries/Utilities/useWindowDimensions").default,
  );
});

it("preserves the background on a linked primary action", async () => {
  await renderRouter({
    index: () => <Action href="/report/lost" label="Open report" />,
    "report/lost": () => null,
  }, { initialUrl: "/" });
  expect(await screen.findByRole("link", { name: "Open report" })).toHaveStyle({
    backgroundColor: "#07534c",
    opacity: 1,
  });
});

it("renders the branded home and both reporting links", async () => {
  await renderRouter({ index: HomeScreen }, { initialUrl: "/" });
  expect(await screen.findByText("Welcome to ReFind AI")).toBeTruthy();
  expect(screen.getByRole("image", { name: /keys, a wallet/i })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Report Lost Item" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Report Found Item" })).toBeTruthy();
  expect(screen.queryByText(/admin|moderation/i)).toBeNull();
});

it.each(["light", "dark"] as const)("renders both enabled report cards in %s mode", async (scheme) => {
  jest.mocked(useColorScheme).mockReturnValue(scheme);
  await renderRouter({ index: HomeScreen }, { initialUrl: "/" });
  const lost = await screen.findByRole("link", { name: "Report Lost Item" });
  const found = screen.getByRole("link", { name: "Report Found Item" });
  for (const [card, kind, title] of [[lost, "lost", "I Lost an Item"], [found, "found", "I Found an Item"]] as const) {
    const colors = reportActionColors[scheme];
    const surface = screen.getByTestId(`report-${kind}-surface`);
    expect(card).toBeEnabled();
    expect(card).toHaveStyle({ padding: 14, flexGrow: 1 });
    expect(surface).toHaveStyle({ backgroundColor: colors.background, borderColor: colors.border, borderRadius: 18 });
    expect(within(card).getByText(title)).toHaveStyle({ color: colors.foreground });
    expect(within(card).getByTestId(`report-${kind}-icon`, { includeHiddenElements: true })).toBeTruthy();
    await fireEvent(card, "focus");
    expect(surface).toHaveStyle({ outlineColor: colors.focus, outlineWidth: 3 });
    await fireEvent(card, "blur");
    await fireEvent(card, "pressIn");
    expect(surface).toHaveStyle({ backgroundColor: colors.pressed });
    await fireEvent(card, "pressOut");
    expect(surface).toHaveStyle({ backgroundColor: colors.background });
  }
});

it.each([[350, 1, "row"], [280, 1, "column"], [350, 2, "column"]] as const)(
  "lays out report cards at content width %i and text scale %i",
  async (width, fontScale, direction) => {
    jest.mocked(useWindowDimensions).mockReturnValue({ width: width + 40, height: 844, scale: 2, fontScale });
    await renderRouter({ index: HomeScreen }, { initialUrl: "/" });
    const cards = await screen.findByTestId("report-actions");
    await fireEvent(cards, "layout", { nativeEvent: { layout: { width } } });
    expect(cards).toHaveStyle({ flexDirection: direction });
    for (const kind of ["lost", "found"]) {
      expect(screen.getByTestId(`report-${kind}-surface`).props.style).toBeDefined();
      if (direction === "row") {
        expect(screen.getByTestId(`report-${kind}-surface`)).toHaveStyle({
          flexBasis: 0, flexGrow: 1, flexShrink: 1, minWidth: 0,
        });
      }
    }
  },
);

it.each(["Skip", "Get Started"])("allows %s and only stores onboarding completion", async (button) => {
  await renderRouter(publicRoutes, { initialUrl: "/" });
  expect(await screen.findByText("Find what matters.")).toBeTruthy();
  expect(screen.getByText("Verify and recover")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: button }));
  expect(await screen.findByText("Welcome to ReFind AI")).toBeTruthy();
  expect(await AsyncStorage.getAllKeys()).toEqual([ONBOARDING_KEY]);
  expect(await AsyncStorage.getItem(ONBOARDING_KEY)).toBe("1");
});

it("changes tabs and opens a report route with public navigation", async () => {
  await AsyncStorage.setItem(ONBOARDING_KEY, "1");
  await renderRouter(publicRoutes, { initialUrl: "/" });
  expect(await screen.findByText("Welcome to ReFind AI")).toBeTruthy();

  await fireEvent.press(screen.getByText("Notifications"));
  expect(await screen.findByText("No notifications yet")).toBeTruthy();
  await fireEvent.press(screen.getByText("Profile"));
  expect(await screen.findByText("Guest")).toBeTruthy();
  await fireEvent.press(screen.getByText("Search"));
  expect(await screen.findByText("Search is in development")).toBeTruthy();
  await fireEvent.press(screen.getByText("Home"));
  await fireEvent.press(screen.getByText("I Lost an Item"));
  expect(await screen.findByText("Reporting is in development")).toBeTruthy();
  expect(screen.getByRole("header", { name: "Report Lost Item" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /submit|camera/i })).toBeNull();
});

it("opens the found route from the report card description", async () => {
  await AsyncStorage.setItem(ONBOARDING_KEY, "1");
  await renderRouter(publicRoutes, { initialUrl: "/" });
  await fireEvent.press(await screen.findByText("Help return something to its owner."));
  expect(await screen.findByRole("header", { name: "Report Found Item" })).toBeTruthy();
});

it.each(["lost", "found"] as const)("renders the %s placeholder without inputs", async (kind) => {
  await render(<SafeAreaProvider><ReportScreen kind={kind} /></SafeAreaProvider>);
  expect(screen.getByText("Reporting is in development")).toBeTruthy();
  expect(screen.getByText(/private evidence for ownership verification/i)).toBeTruthy();
  expect(screen.queryByRole("button", { name: /submit|camera/i })).toBeNull();
});

it("shows an unavailable service and lets a visitor retry", async () => {
  const service = jest.mocked(getServiceStatus);
  service.mockResolvedValueOnce("unavailable").mockResolvedValueOnce("online");
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(<QueryClientProvider client={queries}><ServiceCard /></QueryClientProvider>);
  expect(await screen.findByText(/service checks are temporarily unavailable/i)).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Check Again" }));
  expect(await screen.findByText("The service checks are online.")).toBeTruthy();
});
