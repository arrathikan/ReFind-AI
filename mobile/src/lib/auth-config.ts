export const mobileClientId = "refind-mobile";
export const mobileRedirect = "refindai://auth/callback";

export function getMobileIssuer(value: string | undefined, development: boolean): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)\d/.test(url.hostname) &&
      /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname);
    return value === url.origin + "/realms/refind-ai" &&
      (url.protocol === "https:" || (development && local && url.protocol === "http:")) ? value : null;
  } catch {
    return null;
  }
}
