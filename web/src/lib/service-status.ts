import "server-only";
import { createApiClient } from "./api-client";
import { getApiConfig } from "./env";

export type ServiceState = "online" | "limited" | "unavailable";

export async function getServiceStatus(): Promise<ServiceState> {
  const config = getApiConfig(process.env);
  if (!config) {
    if (process.env.NODE_ENV === "development") {
      console.warn("ReFind service checks: invalid server configuration.");
    }
    return "unavailable";
  }

  const client = createApiClient(config);
  const results = await Promise.all([client.health(), client.readiness(), client.status()]);
  const [health, readiness, status] = results;
  if (process.env.NODE_ENV === "development" && results.some((result) => !result.ok)) {
    console.warn("ReFind service checks: one or more endpoints could not be verified.");
  }
  if (!health.ok || !status.ok) {
    return "unavailable";
  }
  return readiness.ok && readiness.data.status === "ready" ? "online" : "limited";
}
