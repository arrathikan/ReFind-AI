import { z } from "zod";

const origin = z.url().refine((value) => {
  const url = new URL(value);
  const loopback = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  return !url.username && !url.password &&
    (value === url.origin || value === `${url.origin}/`) &&
    (url.protocol === "https:" || (url.protocol === "http:" && loopback));
});

const configuration = z.object({
  REFIND_API_URL: origin.default("http://127.0.0.1:8000"),
  REFIND_API_TIMEOUT_MS: z.coerce.number().int().min(100).max(10000).default(1500),
});

export function getApiConfig(env: Record<string, string | undefined>) {
  const result = configuration.safeParse(env);
  if (!result.success) {
    return null;
  }
  return {
    origin: new URL(result.data.REFIND_API_URL).origin,
    timeoutMs: result.data.REFIND_API_TIMEOUT_MS,
  };
}
