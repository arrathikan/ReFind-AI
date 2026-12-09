import { z } from "zod";
import type { ApiConfig } from "./api-config";

const healthSchema = z.object({ status: z.literal("healthy") });
const readySchema = z.object({ status: z.literal("ready") });
const unavailableSchema = z.object({ status: z.literal("unavailable") });
const statusSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
  status: z.literal("running"),
});

type Endpoint = "/health" | "/ready" | "/api/v1/status";
type AppResponse = Pick<Response, "status" | "ok" | "json" | "redirected">;
export type ApiFetch = (
  url: string, options: { headers: { Accept: string }; redirect: "error"; signal: AbortSignal },
) => Promise<AppResponse>;
export type ServiceState = "online" | "limited" | "unavailable";
type Result<T> = { ok: true; data: T } | { ok: false; reason: "unavailable" | "invalid_response" };

export function createApiClient(config: ApiConfig, fetch: ApiFetch) {
  async function get<T>(
    path: Endpoint,
    schema: z.ZodType<T>,
    unavailable?: z.ZodType<T>,
  ): Promise<Result<T>> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    try {
      const response = await fetch(`${config.origin}${path}`, {
        headers: { Accept: "application/json" },
        redirect: "error",
        signal: controller.signal,
      });
      const expected = response.ok ? schema : response.status === 503 ? unavailable : undefined;
      if (response.redirected || !expected) return { ok: false, reason: "unavailable" };

      let body: unknown;
      try {
        body = await response.json();
      } catch {
        return { ok: false, reason: controller.signal.aborted ? "unavailable" : "invalid_response" };
      }
      const result = expected.safeParse(body);
      return result.success ? { ok: true, data: result.data } : { ok: false, reason: "invalid_response" };
    } catch {
      return { ok: false, reason: "unavailable" };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    health: () => get("/health", healthSchema),
    readiness: () => get<{ status: "ready" | "unavailable" }>("/ready", readySchema, unavailableSchema),
    status: () => get("/api/v1/status", statusSchema),
  };
}

export function summarizeAvailability(
  health: Result<{ status: "healthy" }>,
  readiness: Result<{ status: "ready" | "unavailable" }>,
  status: Result<z.infer<typeof statusSchema>>,
): ServiceState {
  if (!health.ok || !status.ok) return "unavailable";
  return readiness.ok && readiness.data.status === "ready" ? "online" : "limited";
}
