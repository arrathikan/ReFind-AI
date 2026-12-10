import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { z } from "zod";

const transaction = z.object({
  state: z.string(),
  nonce: z.string(),
  verifier: z.string(),
  expiresAt: z.number().int(),
});

const session = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  accessExpiresAt: z.number().int(),
  expiresAt: z.number().int(),
});

const schemas = { transaction, session };
type CookieType = keyof typeof schemas;
export type WebSession = z.infer<typeof session>;

export function seal<T extends CookieType>(kind: T, value: z.infer<(typeof schemas)[T]>, key: Buffer) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`refind:v1:${kind}`));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const cookie = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url");
  if (cookie.length > 3700) throw new Error("The session exceeds the cookie size limit.");
  return cookie;
}

export function unseal(kind: "session", value: string | undefined, key: Buffer): WebSession | null;
export function unseal(kind: "transaction", value: string | undefined, key: Buffer): z.infer<typeof transaction> | null;
export function unseal(kind: CookieType, value: string | undefined, key: Buffer) {
  if (!value || value.length > 3700) return null;
  try {
    const encrypted = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, encrypted.subarray(0, 12));
    decipher.setAAD(Buffer.from(`refind:v1:${kind}`));
    decipher.setAuthTag(encrypted.subarray(12, 28));
    const result = schemas[kind].parse(JSON.parse(
      Buffer.concat([decipher.update(encrypted.subarray(28)), decipher.final()]).toString("utf8"),
    ));
    return result.expiresAt > Date.now() ? result : null;
  } catch {
    return null;
  }
}
