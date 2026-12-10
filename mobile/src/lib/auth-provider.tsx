import {
  AuthRequest, exchangeCodeAsync, refreshAsync, revokeAsync, TokenTypeHint, type DiscoveryDocument,
} from "expo-auth-session";
import { isRunningInExpoGo } from "expo";
import { randomUUID } from "expo-crypto";
import { fetch } from "expo/fetch";
import * as SecureStore from "expo-secure-store";
import { openAuthSessionAsync } from "expo-web-browser";
import {
  createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState,
} from "react";
import { AppState, Platform } from "react-native";
import { z } from "zod";
import { getApiConfig } from "./api-config";
import { getMobileIssuer, mobileClientId, mobileRedirect } from "./auth-config";
import { createMobileSession, SessionExpired } from "./auth-session";

const storageKey = "refind.auth.refresh.v1";
const storage = {
  read: () => SecureStore.getItemAsync(storageKey),
  write: (token: string) => SecureStore.setItemAsync(storageKey, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  }),
  clear: () => SecureStore.deleteItemAsync(storageKey),
};

const userSchema = z.object({ id: z.uuid(), display_name: z.string().min(1) });
type UserProfile = z.infer<typeof userSchema>;
type State = {
  profile: UserProfile | null;
  busy: boolean;
  message: string | null;
};
type MobileAuth = State & {
  availability: "available" | "expo-go" | "unconfigured";
  signIn: (create: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  loadProfile: () => Promise<void>;
};

const AuthContext = createContext<MobileAuth | null>(null);
const initial = { profile: null, busy: false, message: null };

function getInstance(issuer: string) {
  const prefix = `${issuer}/protocol/openid-connect`;
  let discoveryPromise: Promise<DiscoveryDocument> | undefined;
  function discovery() {
    discoveryPromise ??= (async () => {
      const response = await fetch(`${issuer}/.well-known/openid-configuration`,
        { redirect: "error", signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error("Identity provider unavailable");
      const data = z.object({
        issuer: z.literal(issuer),
        authorization_endpoint: z.literal(`${prefix}/auth`),
        token_endpoint: z.literal(`${prefix}/token`),
        revocation_endpoint: z.literal(`${prefix}/revoke`),
        end_session_endpoint: z.literal(`${prefix}/logout`),
      }).parse(await response.json());
      return {
        authorizationEndpoint: data.authorization_endpoint,
        tokenEndpoint: data.token_endpoint,
        revocationEndpoint: data.revocation_endpoint,
        endSessionEndpoint: data.end_session_endpoint,
      };
    })().catch((error: unknown) => {
      discoveryPromise = undefined;
      throw error;
    });
    return discoveryPromise;
  }
  const session = createMobileSession(storage, async (refreshToken) => {
    try {
      return await refreshAsync({ clientId: mobileClientId, refreshToken }, await discovery());
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "invalid_grant") {
        throw new SessionExpired();
      }
      throw error;
    }
  });
  return { discovery, session };
}

function validatesNonce(idToken: string | undefined, nonce: string, issuer: string) {
  // The ID token comes directly from the trusted code exchange. The API independently verifies
  // the access token. The app does not use ID token claims to authorize requests or show a profile.
  const payload = idToken?.split(".")[1];
  if (!payload) return false;
  const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  return claims.nonce === nonce && claims.iss === issuer && claims.aud === mobileClientId;
}

export function MobileAuthProvider({ children }: PropsWithChildren) {
  const issuer = getMobileIssuer(process.env.EXPO_PUBLIC_OIDC_ISSUER, __DEV__);
  const availability = isRunningInExpoGo()
    ? "expo-go" : issuer && Platform.OS !== "web" ? "available" : "unconfigured";
  const [instance] = useState(() => availability === "available" && issuer ? getInstance(issuer) : null);
  const [state, setState] = useState<State>(() => ({ ...initial, busy: Boolean(instance) }));
  const operation = useRef(false);

  const fetchProfile = useCallback(async () => {
    if (!instance) return null;
    const token = await instance.session.accessToken();
    if (!token) return null;
    const config = getApiConfig(process.env.EXPO_PUBLIC_API_URL, {
      development: __DEV__, platform: Platform.OS === "android" ? "android" : "ios",
    });
    if (!config) throw new Error("Profile service unavailable");
    const response = await fetch(`${config.origin}/api/v1/users/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000), redirect: "error",
    });
    if (response.status === 401 || response.status === 403) {
      await instance.session.signOut();
      return null;
    }
    if (!response.ok) throw new Error("Profile service unavailable");
    return userSchema.parse(await response.json());
  }, [instance]);

  const loadProfile = useCallback(async () => {
    if (!instance || operation.current) return;
    operation.current = true;
    setState((previous) => ({ ...previous, busy: true, message: null }));
    try {
      setState({ ...initial, profile: await fetchProfile() });
    } catch {
      setState({ ...initial, message: "Your profile is temporarily unavailable. Try again." });
    } finally {
      operation.current = false;
    }
  }, [fetchProfile, instance]);

  useEffect(() => {
    if (!instance) return;
    let mounted = true;
    operation.current = true;
    void fetchProfile().then(
      (profile) => { if (mounted) setState({ ...initial, profile }); },
      () => { if (mounted) setState({ ...initial, message: "Your profile is temporarily unavailable. Try again." }); },
    ).finally(() => { if (mounted) operation.current = false; });
    const listener = AppState.addEventListener("change", (next) => {
      if (next === "active") void loadProfile();
    });
    return () => { mounted = false; listener.remove(); };
  }, [fetchProfile, instance, loadProfile]);

  async function signIn(create: boolean) {
    if (!issuer || !instance || operation.current) return;
    operation.current = true;
    setState({ ...initial, busy: true });
    try {
      const nonce = randomUUID();
      const request = new AuthRequest({
        clientId: mobileClientId,
        redirectUri: mobileRedirect,
        scopes: ["openid", "email"],
        usePKCE: true,
        extraParams: { nonce, ...(create ? { prompt: "create" } : {}) },
      });
      const discovery = await instance.discovery();
      const result = await request.promptAsync(discovery);
      if (result.type === "dismiss" || result.type === "cancel") {
        setState(initial);
        return;
      }
      if (result.type !== "success" || result.params.state !== request.state || !request.codeVerifier) {
        throw new Error("Sign-in could not be confirmed");
      }
      const tokens = await exchangeCodeAsync({
        clientId: mobileClientId,
        code: result.params.code,
        redirectUri: mobileRedirect,
        extraParams: { code_verifier: request.codeVerifier },
      }, discovery);
      if (tokens.tokenType.toLowerCase() !== "bearer" || !validatesNonce(tokens.idToken, nonce, issuer)) {
        throw new Error("Unexpected token response");
      }
      await instance.session.signIn(tokens);
      const profile = await fetchProfile();
      setState({ ...initial, profile, message: profile ? null : "Your account could not be verified." });
    } catch {
      setState({ ...initial, message: "Sign-in could not finish. Please try again." });
    } finally {
      operation.current = false;
    }
  }

  async function signOut() {
    if (!instance || operation.current) return;
    operation.current = true;
    setState((previous) => ({ ...previous, busy: true }));
    try {
      const token = await instance.session.signOut();
      const discovery = await instance.discovery();
      if (token) await revokeAsync({ clientId: mobileClientId, token, tokenTypeHint: TokenTypeHint.RefreshToken }, discovery).catch(() => false);
      const url = new URL(discovery.endSessionEndpoint!);
      url.searchParams.set("client_id", mobileClientId);
      url.searchParams.set("post_logout_redirect_uri", mobileRedirect);
      const result = await openAuthSessionAsync(url.href, mobileRedirect);
      setState({ ...initial, message: result.type === "success" ? null :
        "Signed out on this device. Browser sign-out was not confirmed." });
    } catch {
      setState({ ...initial, message: "Sign-out could not be confirmed. Please try again." });
    } finally {
      operation.current = false;
    }
  }

  return <AuthContext value={{ ...state, availability, signIn, signOut, loadProfile }}>{children}</AuthContext>;
}

export function useMobileAuth(): MobileAuth {
  return useContext(AuthContext) ?? {
    ...initial, availability: "unconfigured",
    signIn: async () => {}, signOut: async () => {}, loadProfile: async () => {},
  };
}
