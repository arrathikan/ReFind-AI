import { createApiClient, summarizeAvailability, type ApiFetch } from "@/lib/api-client";
import { getApiConfig } from "@/lib/api-config";

const config = { origin: "http://127.0.0.1:8000", timeoutMs: 100 };
const development = { development: true, platform: "ios" } as const;
const production = { ...development, development: false };

function response(status: number, data: unknown, redirected = false): Awaited<ReturnType<ApiFetch>> {
  return {
    status, ok: status >= 200 && status < 300, redirected,
    json: async () => data,
  };
}

describe("API origin", () => {
  it("uses simulator and emulator defaults during development", () => {
    expect(getApiConfig("", development)?.origin).toBe("http://127.0.0.1:8000");
    expect(getApiConfig(undefined, { development: true, platform: "android" })?.origin)
      .toBe("http://10.0.2.2:8000");
  });

  it("accepts a configured LAN origin for development and a secure release origin", () => {
    expect(getApiConfig("http://192.168.1.12:8000/", development)?.origin)
      .toBe("http://192.168.1.12:8000");
    expect(getApiConfig("https://api.example.test", production)?.origin)
      .toBe("https://api.example.test");
    expect(getApiConfig(undefined, production)).toBeNull();
    expect(getApiConfig("http://192.168.1.12:8000", production)).toBeNull();
  });

  it.each([
    "https://user:fixture@api.example.test", "https://api.example.test/extra",
    "https://api.example.test/?q=value", "https://api.example.test/#fragment", "ftp://api.example.test",
  ])("rejects an unsafe origin %s", (url) => {
    expect(getApiConfig(url, development)).toBeNull();
  });
});

describe("mobile FastAPI client", () => {
  it("validates all existing service responses and uses known destinations", async () => {
    const fetch = jest.fn<ReturnType<ApiFetch>, Parameters<ApiFetch>>()
      .mockResolvedValueOnce(response(200, { status: "healthy" }))
      .mockResolvedValueOnce(response(200, { status: "ready" }))
      .mockResolvedValueOnce(response(200, { name: "ReFind AI", version: "0.1.0", status: "running" }));
    const api = createApiClient(config, fetch);
    const result = await Promise.all([api.health(), api.readiness(), api.status()]);
    expect(summarizeAvailability(...result)).toBe("online");
    expect(fetch.mock.calls.map(([url, options]) => [url, options.redirect])).toEqual([
      [config.origin + "/health", "error"],
      [config.origin + "/ready", "error"],
      [config.origin + "/api/v1/status", "error"],
    ]);
  });

  it("reports limited availability when readiness returns the documented 503", async () => {
    const fetch = jest.fn<ReturnType<ApiFetch>, Parameters<ApiFetch>>()
      .mockResolvedValueOnce(response(200, { status: "healthy" }))
      .mockResolvedValueOnce(response(503, { status: "unavailable" }))
      .mockResolvedValueOnce(response(200, { name: "ReFind AI", version: "0.1.0", status: "running" }));
    const api = createApiClient(config, fetch);
    expect(summarizeAvailability(...await Promise.all([api.health(), api.readiness(), api.status()])))
      .toBe("limited");
  });

  it("rejects malformed, inconsistent, redirected, or failed responses safely", async () => {
    const fetch = jest.fn<ReturnType<ApiFetch>, Parameters<ApiFetch>>()
      .mockResolvedValueOnce(response(200, { status: "false-health" }))
      .mockResolvedValueOnce(response(503, { status: "ready" }))
      .mockResolvedValueOnce(response(200, { status: "healthy" }, true))
      .mockRejectedValueOnce(new Error("fixture internal host"));
    const api = createApiClient(config, fetch);
    await expect(api.health()).resolves.toEqual({ ok: false, reason: "invalid_response" });
    await expect(api.readiness()).resolves.toEqual({ ok: false, reason: "invalid_response" });
    await expect(api.health()).resolves.toEqual({ ok: false, reason: "unavailable" });
    await expect(api.status()).resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("aborts a request at its deadline", async () => {
    jest.useFakeTimers();
    try {
      const fetch = jest.fn<ReturnType<ApiFetch>, Parameters<ApiFetch>>().mockImplementation((_url, { signal }) => new Promise((_done, reject) => {
        signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true });
      }));
      const pending = createApiClient(config, fetch).health();
      await jest.advanceTimersByTimeAsync(config.timeoutMs);
      await expect(pending).resolves.toEqual({ ok: false, reason: "unavailable" });
      expect(fetch.mock.calls[0][1].signal.aborted).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });
});
