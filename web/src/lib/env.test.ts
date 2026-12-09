import { describe, expect, it } from "vitest";
import { getApiConfig } from "./env";

describe("backend environment", () => {
  it("defaults to the local FastAPI address", () => {
    expect(getApiConfig({})).toEqual({ origin: "http://127.0.0.1:8000", timeoutMs: 1500 });
  });

  it("accepts a configured HTTPS origin and timeout", () => {
    expect(getApiConfig({
      REFIND_API_URL: "https://api.example.test/",
      REFIND_API_TIMEOUT_MS: "2750",
    })).toEqual({ origin: "https://api.example.test", timeoutMs: 2750 });
  });

  it.each([
    "http://api.example.test", "file:///etc/example", "https://user:sample@api.example.test",
    "https://api.example.test/path", "https://api.example.test/?q=value", "https://api.example.test/#anchor",
  ])("rejects unsafe API origins (%s)", (url) => {
    expect(getApiConfig({ REFIND_API_URL: url })).toBeNull();
  });

  it.each(["0", "20000", "", "not-a-number"])("rejects invalid timeout %j", (value) => {
    expect(getApiConfig({ REFIND_API_TIMEOUT_MS: value })).toBeNull();
  });
});
