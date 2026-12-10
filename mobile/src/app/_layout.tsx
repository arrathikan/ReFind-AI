import "../../global.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Action, Lead, Page } from "@/components/ui";
import { MobileAuthProvider } from "@/lib/auth-provider";
import { OnboardingProvider } from "@/lib/onboarding";
import { usePalette } from "@/theme/colors";

export default function RootLayout() {
  const { colors, isDark } = usePalette();
  const [queries] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 30_000 } },
  }));

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queries}>
        <MobileAuthProvider>
          <OnboardingProvider>
            <StatusBar style={isDark ? "light" : "dark"} />
            <Stack screenOptions={{
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.ink,
              headerBackButtonDisplayMode: "minimal",
              contentStyle: { backgroundColor: colors.background },
            }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="onboarding" options={{ headerShown: false }} />
              <Stack.Screen name="report/lost" options={{ title: "Lost Item" }} />
              <Stack.Screen name="report/found" options={{ title: "Found Item" }} />
              <Stack.Screen name="matches" options={{ title: "AI Matches" }} />
              <Stack.Screen name="messages" options={{ title: "Messages" }} />
              <Stack.Screen name="settings" options={{ title: "Settings" }} />
              <Stack.Screen name="about" options={{ title: "About" }} />
              <Stack.Screen name="privacy" options={{ title: "Privacy" }} />
              <Stack.Screen name="sign-in" options={{ title: "Account" }} />
              <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
              <Stack.Screen name="+not-found" options={{ title: "Screen Unavailable" }} />
            </Stack>
          </OnboardingProvider>
        </MobileAuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <Page safeTop>
        <Lead title="We couldn’t open this screen" description="Try loading the screen again." />
        <Action label="Try Again" onPress={retry} />
        <Action label="Go to Home" href="/" variant="outline" />
      </Page>
    </SafeAreaProvider>
  );
}
