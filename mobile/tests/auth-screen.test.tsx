import { fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import SignInScreen from "@/app/sign-in";
import ProfileScreen from "@/app/(tabs)/profile";
import { useMobileAuth } from "@/lib/auth-provider";

jest.mock("@/lib/auth-provider", () => ({ useMobileAuth: jest.fn() }));

const auth = jest.mocked(useMobileAuth);
const signIn = jest.fn(async () => {});
const signOut = jest.fn(async () => {});
const guest = {
  profile: null, busy: false, message: null, availability: "available" as const,
  signIn, signOut, loadProfile: async () => {},
};

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockReturnValue(guest);
});

it("routes sign-in and create-account actions through the browser adapter", async () => {
  await render(<SafeAreaProvider><SignInScreen /></SafeAreaProvider>);
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  await fireEvent.press(screen.getByRole("button", { name: "Create account" }));
  expect(signIn.mock.calls).toEqual([[false], [true]]);
});

it("explains Expo Go authentication limits and omits browser actions", async () => {
  auth.mockReturnValue({ ...guest, availability: "expo-go" });
  await render(<SafeAreaProvider><SignInScreen /></SafeAreaProvider>);
  expect(screen.getByText(/development build/i)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
});

it("shows the authenticated name and lets the user sign out", async () => {
  auth.mockReturnValue({ ...guest, profile: { id: "fixture", display_name: "Test Account" } });
  await render(<SafeAreaProvider><ProfileScreen /></SafeAreaProvider>);
  expect(screen.getByText("Test Account")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
  expect(signOut).toHaveBeenCalledTimes(1);
});

it("shows a safe account error without disabling the next attempt", async () => {
  auth.mockReturnValue({ ...guest, message: "Sign-in could not finish. Please try again." });
  await render(<SafeAreaProvider><SignInScreen /></SafeAreaProvider>);
  expect(screen.getByText(/could not finish/i)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
});
