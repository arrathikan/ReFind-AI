export type ApiConfig = { origin: string; timeoutMs: number };

export function getApiConfig(
  value: string | undefined,
  { development, platform }: { development: boolean; platform: "android" | "ios" },
): ApiConfig | null {
  const defaultOrigin = platform === "android" ? "http://10.0.2.2:8000" : "http://127.0.0.1:8000";
  const candidate = value?.trim() || (development ? defaultOrigin : "");
  try {
    const origin = new URL(candidate);
    if (
      origin.username || origin.password ||
      !(candidate === origin.origin || candidate === `${origin.origin}/`) ||
      !(origin.protocol === "https:" || (development && origin.protocol === "http:"))
    ) {
      return null;
    }
    return { origin: origin.origin, timeoutMs: 1800 };
  } catch {
    return null;
  }
}
