import { describe, expect, it, vi } from "vitest";
import { createApiClient } from "./api-client";

const config = { origin: "http://127.0.0.1:8000", timeoutMs: 1500 };

describe("typed backend client", () => {
  it("calls and validates the three existing FastAPI endpoints", async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ status: "healthy" }))
      .mockResolvedValueOnce(Response.json({ status: "ready" }))
      .mockResolvedValueOnce(Response.json({ status: "running", name: "ReFind AI", version: "0.1.0" }));
    const client = createApiClient(config, request);
    await expect(client.health()).resolves.toEqual({ ok: true, data: { status: "healthy" } });
    await expect(client.readiness()).resolves.toEqual({ ok: true, data: { status: "ready" } });
    await expect(client.status()).resolves.toEqual({ ok: true, data: {
      status: "running", name: "ReFind AI", version: "0.1.0",
    } });
    expect(request.mock.calls.map(([url]) => String(url))).toEqual([
      "http://127.0.0.1:8000/health", "http://127.0.0.1:8000/ready", "http://127.0.0.1:8000/api/v1/status",
    ]);
    expect(request.mock.calls[0][1]).toMatchObject({ redirect: "error", cache: "no-store" });
  });

  it("treats a validated readiness 503 as an unavailable database", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ status: "unavailable" }, { status: 503 }));
    await expect(createApiClient(config, request).readiness()).resolves.toEqual({
      ok: true, data: { status: "unavailable" },
    });
  });

  it("rejects inconsistent readiness status and malformed payloads", async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ status: "ready" }, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ status: "green" }))
      .mockResolvedValueOnce(new Response("<html>Some upstream error</html>"));
    const client = createApiClient(config, request);
    for (const result of [await client.readiness(), await client.health(), await client.status()]) {
      expect(result).toEqual({ ok: false, reason: "invalid_response" });
    }
  });

  it("handles connection failures without leaking exception details", async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error("internal host details"));
    await expect(createApiClient(config, request).health()).resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("applies a deadline to requests", async () => {
    const request = vi.fn<typeof fetch>((_url, options) => new Promise((_resolve, reject) => {
      options!.signal!.addEventListener("abort", () => reject(options!.signal!.reason), { once: true });
    }));
    await expect(createApiClient({ ...config, timeoutMs: 100 }, request).health()).resolves.toEqual({
      ok: false, reason: "unavailable",
    });
  });
});
