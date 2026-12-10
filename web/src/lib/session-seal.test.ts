import { describe, expect, it } from "vitest";
import { getAuthConfig } from "./auth-config";
import { seal, unseal } from "./session-seal";

const key = Buffer.alloc(32, 5);
const session = { accessToken: "access", refreshToken: "refresh", accessExpiresAt: Date.now() + 8000, expiresAt: Date.now() + 16000 };

describe("server session cookies", () => {
  it("encrypts credentials and rejects modification or another cookie purpose", () => {
    const cookie = seal("session", session, key);
    expect(cookie).not.toContain("refresh");
    expect(unseal("session", cookie, key)).toEqual(session);
    expect(unseal("transaction", cookie, key)).toBeNull();
    expect(unseal("session", cookie, Buffer.alloc(32, 6))).toBeNull();
    const bytes = Buffer.from(cookie, "base64url");
    bytes[30] ^= 1;
    expect(unseal("session", bytes.toString("base64url"), key)).toBeNull();
  });

  it("rejects expired sessions", () => {
    const expired = seal("session", { ...session, expiresAt: Date.now() - 1 }, key);
    expect(unseal("session", expired, key)).toBeNull();
  });
});

describe("OIDC deployment configuration", () => {
  const variables = {
    REFIND_WEB_ORIGIN: "https://web.example.test",
    REFIND_OIDC_ISSUER: "https://identity.example.test/realms/refind-ai",
    REFIND_WEB_SESSION_KEY: key.toString("hex"),
    REFIND_WEB_CLIENT_SECRET: "disposable-fixture-secret",
  };

  it("uses secure cookies on HTTPS and requires opt-in for local HTTP", () => {
    expect(getAuthConfig(variables)?.secureCookies).toBe(true);
    const local = { ...variables, REFIND_WEB_ORIGIN: "http://localhost:3000", REFIND_OIDC_ISSUER: "http://localhost:8080/realms/refind-ai" };
    expect(getAuthConfig(local)).toBeNull();
    expect(getAuthConfig({ ...local, REFIND_AUTH_ALLOW_DEV_HTTP: "true" })?.secureCookies).toBe(false);
    expect(getAuthConfig({ ...local, REFIND_WEB_ORIGIN: "http://public.test", REFIND_AUTH_ALLOW_DEV_HTTP: "true" })).toBeNull();
  });

  it("rejects non-canonical origins, wrong realms, and credentials", () => {
    for (const issuer of ["https://identity.example.test/realms/master", "https://identity.example.test/realms/refind-ai?redirect=evil", "https://user:secret@identity.example.test/realms/refind-ai"]) {
      expect(getAuthConfig({ ...variables, REFIND_OIDC_ISSUER: issuer })).toBeNull();
    }
  });
});
