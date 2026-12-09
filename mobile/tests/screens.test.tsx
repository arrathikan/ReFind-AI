import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Slot } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { SafeAreaProvider } from "react-native-safe-area-context";
import TabLayout from "@/app/(tabs)/_layout";
import HomeRoute from "@/app/(tabs)/index";
import NotificationsScreen from "@/app/(tabs)/notifications";
import ProfileScreen from "@/app/(tabs)/profile";
import SearchScreen from "@/app/(tabs)/search";
import { HomeScreen } from "@/features/home";
import { OnboardingScreen } from "@/features/onboarding-screen";
import { ReportScreen } from "@/features/report-screen";
import { ServiceCard } from "@/features/service-card";
import { ONBOARDING_KEY, OnboardingProvider } from "@/lib/onboarding";
import { getServiceStatus } from "@/lib/service-status";

jest.mock("@/lib/service-status", () => ({ getServiceStatus: jest.fn() }));
jest.mock("@/components/animated-view", () => ({
  FadeInView: jest.requireActual("react-native").View,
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

it("renders the branded home and both reporting links", async () => {
  await renderRouter({ index: HomeScreen }, { initialUrl: "/" });
  expect(await screen.findByText("Welcome to ReFind AI")).toBeTruthy();
  expect(screen.getByRole("image", { name: /keys, a wallet/i })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Report Lost Item" })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Report Found Item" })).toBeTruthy();
  expect(screen.queryByText(/admin|moderation/i)).toBeNull();
});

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
  await fireEvent.press(screen.getByRole("link", { name: "Report Lost Item" }));
  expect(await screen.findByText("Reporting is in development")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /submit|camera/i })).toBeNull();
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
