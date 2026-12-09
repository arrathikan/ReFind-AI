import { z } from "zod";
import type { getApiConfig } from "./env";

const health = z.object({ status: z.literal("healthy") });
const readiness = z.object({ status: z.enum(["ready", "unavailable"]) });
const status = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  status: z.literal("running"),
});

type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "unavailable" | "invalid_response" };

export function createApiClient(
  config: NonNullable<ReturnType<typeof getApiConfig>>,
  request: typeof fetch = fetch,
) {
  async function get<T>(
    path: "/health" | "/ready" | "/api/v1/status",
    schema: z.ZodType<T>,
  ): Promise<ApiResult<T>> {
    try {
      const response = await request(new URL(path, config.origin), {
        headers: { Accept: "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(config.timeoutMs),
      });
      const readinessUnavailable = path === "/ready" && response.status === 503;
      if (!response.ok && !readinessUnavailable) {
        return { ok: false, reason: "unavailable" };
      }

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        return { ok: false, reason: "invalid_response" };
      }

      const validated = schema.safeParse(body);
      if (!validated.success || (path === "/ready" &&
        (readiness.safeParse(body).data?.status === "unavailable") !== readinessUnavailable)) {
        return { ok: false, reason: "invalid_response" };
      }
      return { ok: true, data: validated.data };
    } catch {
      return { ok: false, reason: "unavailable" };
    }
  }

  return {
    health: () => get("/health", health),
    readiness: () => get("/ready", readiness),
    status: () => get("/api/v1/status", status),
  };
}
