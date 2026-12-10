import { z } from "zod";

const envSchema = z.object({
  REFIND_WEB_ORIGIN: z.url(),
  REFIND_OIDC_ISSUER: z.url(),
  REFIND_WEB_CLIENT_SECRET: z.string().min(24),
  REFIND_WEB_SESSION_KEY: z.string().regex(/^[a-f0-9]{64}$/i),
  REFIND_AUTH_ALLOW_DEV_HTTP: z.enum(["true", "false"]).default("false"),
});

function isLocalHost(host: string) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(host);
}

function isPrivateHost(host: string) {
  return isLocalHost(host) || /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)\d/.test(host)
    && /^\d+\.\d+\.\d+\.\d+$/.test(host);
}

export function getAuthConfig(env: Record<string, string | undefined> = process.env) {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) return null;
  const settings = parsed.data;
  const site = new URL(settings.REFIND_WEB_ORIGIN);
  const issuer = new URL(settings.REFIND_OIDC_ISSUER);
  const local = settings.REFIND_AUTH_ALLOW_DEV_HTTP === "true" && isLocalHost(site.hostname);
  if (site.origin !== settings.REFIND_WEB_ORIGIN ||
      issuer.origin + "/realms/refind-ai" !== settings.REFIND_OIDC_ISSUER ||
      !(site.protocol === "https:" || (local && site.protocol === "http:")) ||
      !(issuer.protocol === "https:" || (local && issuer.protocol === "http:" && isPrivateHost(issuer.hostname)))) {
    return null;
  }
  return {
    site,
    issuer,
    clientSecret: settings.REFIND_WEB_CLIENT_SECRET,
    key: Buffer.from(settings.REFIND_WEB_SESSION_KEY, "hex"),
    secureCookies: site.protocol === "https:",
  };
}

export type AuthConfig = NonNullable<ReturnType<typeof getAuthConfig>>;
