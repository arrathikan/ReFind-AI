import { Action, Copy, Lead, Loading, Page } from "@/components/ui";
import { useMobileAuth } from "@/lib/auth-provider";

export default function SignInScreen() {
  const auth = useMobileAuth();
  return (
    <Page>
      <Lead title="Sign in to ReFind AI" description="Use the same account on the website and mobile app." />
      {auth.message && <Copy accessibilityLiveRegion="polite">{auth.message}</Copy>}
      {auth.availability === "expo-go" ? (
        <Copy>Account sign-in requires a ReFind AI development build. You can continue browsing in Expo Go.</Copy>
      ) : auth.availability === "unconfigured" ? (
        <Copy>Account sign-in is temporarily unavailable.</Copy>
      ) : auth.profile ? (
        <Action href="/profile" label="Open Profile" />
      ) : (
        <>
          {auth.busy && <Loading label="Opening your account…" />}
          <Action label="Sign in" disabled={auth.busy} onPress={() => void auth.signIn(false)} />
          <Action label="Create account" variant="outline" disabled={auth.busy} onPress={() => void auth.signIn(true)} />
        </>
      )}
    </Page>
  );
}
