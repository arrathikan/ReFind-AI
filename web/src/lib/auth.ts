import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import * as oidc from "openid-client";
import { z } from "zod";
import { getAuthConfig, type AuthConfig } from "./auth-config";
import { getApiConfig } from "./env";
import { seal, unseal, type WebSession } from "./session-seal";

export const webClientId = "refind-web";
const sessionDuration = 8 * 60 * 60;
const transactionDuration = 10 * 60;
const providerEndpoints = {
  authorization_endpoint: "auth",
  token_endpoint: "token",
  jwks_uri: "certs",
  end_session_endpoint: "logout",
  revocation_endpoint: "revoke",
} as const;

let provider: Promise<oidc.Configuration> | undefined;

export function discovery(config: AuthConfig) {
  provider ??= oidc.discovery(
    config.issuer, webClientId, { id_token_signed_response_alg: "RS256" },
    oidc.ClientSecretBasic(config.clientSecret), {
      timeout: 5,
      execute: config.issuer.protocol === "http:" ? [oidc.allowInsecureRequests] : [],
    },
  ).then((client) => {
    const metadata = client.serverMetadata();
    for (const [name, suffix] of Object.entries(providerEndpoints)) {
      if (metadata[name] !== `${config.issuer.href}/protocol/openid-connect/${suffix}`) {
        throw new Error("Unexpected identity provider configuration.");
      }
    }
    oidc.enableNonRepudiationChecks(client);
    return client;
  }).catch((error: unknown) => {
    provider = undefined;
    throw error;
  });
  return provider;
}

export function cookieName(config: AuthConfig, kind: "session" | "transaction") {
  return `${config.secureCookies ? "__Host-" : ""}refind-${kind}`;
}

function setCookie(response: NextResponse, config: AuthConfig, kind: "session" | "transaction",
  value: string, maxAge: number) {
  response.cookies.set(cookieName(config, kind), value, {
    path: "/", httpOnly: true, secure: config.secureCookies, sameSite: "lax", maxAge,
  });
}

export function clearCookie(response: NextResponse, config: AuthConfig, kind: "session" | "transaction") {
  setCookie(response, config, kind, "", 0);
}

export async function readWebSession(config = getAuthConfig()): Promise<WebSession | null> {
  if (!config) return null;
  return unseal("session", (await cookies()).get(cookieName(config, "session"))?.value, config.key);
}

export function needsRenewal(session: WebSession) {
  return session.accessExpiresAt <= Date.now() + 10_000;
}

export async function signIn(config: AuthConfig, create: boolean) {
  const client = await discovery(config);
  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const url = oidc.buildAuthorizationUrl(client, {
    redirect_uri: new URL("/auth/callback", config.site).href,
    scope: "openid email",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    state,
    nonce,
    ...(create ? { prompt: "create" } : {}),
  });
  return { url, transaction: { verifier, state, nonce, expiresAt: Date.now() + transactionDuration * 1000 } };
}

export function saveTransaction(response: NextResponse, config: AuthConfig,
  transaction: Awaited<ReturnType<typeof signIn>>["transaction"]) {
  setCookie(response, config, "transaction", seal("transaction", transaction, config.key), transactionDuration);
}

function sessionFromGrant(grant: Awaited<ReturnType<typeof oidc.refreshTokenGrant>>, expiresAt: number): WebSession {
  if (grant.token_type.toLowerCase() !== "bearer" || !grant.refresh_token || !grant.expires_in) {
    throw new Error("The provider did not issue a usable session.");
  }
  return {
    accessToken: grant.access_token,
    refreshToken: grant.refresh_token,
    accessExpiresAt: Date.now() + grant.expires_in * 1000,
    expiresAt,
  };
}

export function saveSession(response: NextResponse, config: AuthConfig, session: WebSession) {
  setCookie(response, config, "session", seal("session", session, config.key), Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)));
}

export async function completeSignIn(config: AuthConfig, search: string, encrypted: string | undefined) {
  const transaction = unseal("transaction", encrypted, config.key);
  if (!transaction) throw new Error("The sign-in request expired.");
  const callback = new URL("/auth/callback", config.site);
  callback.search = search;
  const grant = await oidc.authorizationCodeGrant(await discovery(config), callback, {
    expectedState: transaction.state,
    expectedNonce: transaction.nonce,
    pkceCodeVerifier: transaction.verifier,
    idTokenExpected: true,
  });
  return sessionFromGrant(grant, Date.now() + sessionDuration * 1000);
}

const refreshes = new Map<string, Promise<WebSession>>();

export async function refreshSession(config: AuthConfig, previous: WebSession) {
  if (previous.accessExpiresAt > Date.now() + 10_000) return previous;
  const id = createHash("sha256").update(previous.refreshToken).digest("hex");
  if (refreshes.has(id)) return refreshes.get(id)!;
  const next = discovery(config)
    .then((client) => oidc.refreshTokenGrant(client, previous.refreshToken))
    .then((grant) => sessionFromGrant(grant, previous.expiresAt));
  refreshes.set(id, next);
  try {
    return await next;
  } finally {
    refreshes.delete(id);
  }
}

export async function endSession(config: AuthConfig, session: WebSession | null): Promise<URL> {
  const client = await discovery(config);
  if (session) {
    await oidc.tokenRevocation(client, session.refreshToken, { token_type_hint: "refresh_token" }).catch(() => undefined);
  }
  return oidc.buildEndSessionUrl(client, {
    client_id: webClientId,
    post_logout_redirect_uri: new URL("/profile", config.site).href,
  });
}

const profile = z.object({ id: z.uuid(), display_name: z.string().min(1) });

export async function getUserProfile(session: WebSession) {
  const config = getApiConfig(process.env);
  if (!config) return { state: "unavailable" } as const;
  try {
    const response = await fetch(new URL("/api/v1/users/me", config.origin), {
      headers: { Authorization: `Bearer ${session.accessToken}`, Accept: "application/json" },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(config.timeoutMs),
    });
    if (response.status === 401 || response.status === 403) return { state: "denied" } as const;
    if (!response.ok) return { state: "unavailable" } as const;
    return { state: "signed-in", data: profile.parse(await response.json()) } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}
