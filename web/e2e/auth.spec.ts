import { createHash, randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { seal, unseal } from "../src/lib/session-seal";

const issuer = process.env.REFIND_OIDC_ISSUER!;
const api = process.env.REFIND_API_URL!;
const web = process.env.REFIND_WEB_ORIGIN!;
const mailpit = `http://127.0.0.1:${process.env.REFIND_MAILPIT_PORT}`;
const displayName = "Disposable ReFind Tester";

test("auth routes reject missing transactions and ignore untrusted return URLs", async ({ request }) => {
  const callback = await request.get(`${web}/auth/callback?code=fixture&state=unknown`, { maxRedirects: 0 });
  expect(callback.status()).toBe(303);
  expect(callback.headers().location).toBe(`${web}/profile?auth=failed`);
  const start = await request.get(`${web}/auth/sign-in?returnTo=https://outside.example.test`, { maxRedirects: 0 });
  expect(start.status()).toBe(303);
  const redirect = new URL(start.headers().location);
  expect(redirect.origin).toBe(new URL(issuer).origin);
  expect(redirect.searchParams.get("redirect_uri")).toBe(`${web}/auth/callback`);
  expect(redirect.searchParams.get("code_challenge_method")).toBe("S256");
});

async function mailLink(email: string, previous?: string) {
  let emailLink: { url: string; id: string } | undefined;
  await expect.poll(async () => {
    const result = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const data = await result.json() as { messages?: { ID: string }[] };
    for (const message of data.messages ?? []) {
      if (message.ID === previous) continue;
      const item = await fetch(`${mailpit}/api/v1/message/${message.ID}`);
      const body = await item.json() as { Text?: string };
      const href = body.Text?.match(/https?:\/\/[^\s<>]+\/login-actions\/action-token\?[^\s<>]+/)?.[0];
      if (href && new URL(href).origin === new URL(issuer).origin) {
        emailLink = { url: href, id: message.ID };
        return true;
      }
    }
    return false;
  }, { timeout: 20_000 }).toBe(true);
  return emailLink!;
}

async function login(page: Page, email: string, password: string) {
  await page.locator("input[name=username]").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.locator("#kc-login").click();
}

async function configurePassword(page: Page, password: string) {
  await page.locator("input[name=password-new]").fill(password);
  await page.locator("input[name=password-confirm]").fill(password);
  await page.locator('input[type="submit"], button[type="submit"]').click();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Sign out" }).click();
  const confirm = page.locator("#kc-logout");
  const guest = page.getByRole("heading", { name: "Guest" });
  await expect(confirm.or(guest)).toBeVisible();
  if (await confirm.isVisible()) await confirm.click();
  await expect(page).toHaveURL(`${web}/profile`);
  await expect(guest).toBeVisible();
}

test("real registration, verification, password recovery and shared desktop/mobile identity", async ({ page, browser, request }) => {
  const suffix = randomBytes(6).toString("hex");
  const email = `refind-${suffix}@example.test`;
  const initialPassword = randomBytes(22).toString("hex");
  const newPassword = randomBytes(22).toString("hex");
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Guest" })).toBeVisible();
  expect((await request.get(`${api}/api/v1/users/me`)).status()).toBe(401);
  expect((await request.post(`${web}/auth/logout`, { headers: { Origin: "https://outside.example.test" } })).status()).toBe(403);
  await page.getByRole("link", { name: "Create account" }).click();
  await expect(page).toHaveURL(/prompt=create/);
  const display = page.locator('input[name="displayName"]');
  await expect(display).toBeVisible();
  const screenshot = process.env.REFIND_AUTH_SCREENSHOT_DIR;
  if (screenshot) {
    await mkdir(screenshot, { recursive: true });
    await page.screenshot({ path: join(screenshot, "keycloak-register.png") });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.screenshot({ path: join(screenshot, "keycloak-register-dark.png") });
    await page.emulateMedia({ colorScheme: "light" });
  }
  await display.fill(displayName);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[type="submit"], button[type="submit"]').click();
  const verification = await mailLink(email);
  await page.goto(verification.url);
  const proceed = page.getByRole("link", { name: /click here to proceed|continue/i });
  if (await proceed.isVisible()) await proceed.click();
  await configurePassword(page, initialPassword);
  await page.waitForURL(`${web}/profile`);
  const cookie = (await page.context().cookies()).find((entry) => entry.name === "refind-session");
  expect(cookie?.httpOnly).toBe(true);
  const key = Buffer.from(process.env.REFIND_WEB_SESSION_KEY!, "hex");
  const session = unseal("session", cookie?.value, key);
  expect(Boolean(session)).toBe(true);
  const claims = JSON.parse(Buffer.from(session!.accessToken.split(".")[1], "base64url").toString("utf8"));
  expect({ type: claims.typ, client: claims.azp, verified: claims.email_verified, audience: claims.aud }).toEqual({
    type: "Bearer", client: "refind-web", verified: true, audience: "refind-api",
  });
  expect(typeof claims.sub === "string" && claims.sub.length > 0).toBe(true);
  const webProfileResponse = await request.get(`${api}/api/v1/users/me`, { headers: {
    Authorization: `Bearer ${session!.accessToken}`,
  } });
  expect(webProfileResponse.status()).toBe(200);
  const webProfile = await webProfileResponse.json() as { id: string; display_name: string };
  await expect(page.getByRole("heading", { name: displayName })).toBeVisible();

  const reuse = await browser.newContext();
  try {
    const replay = await reuse.newPage();
    await replay.goto(verification.url);
    await expect(replay.getByRole("heading", { name: "Email address verified" })).toBeVisible();
    expect((await reuse.cookies()).some((item) => item.name === "refind-session")).toBe(false);
  } finally {
    await reuse.close();
  }

  const expiringCookie = seal("session", { ...session!, accessExpiresAt: Date.now() - 1 }, key);
  await page.context().addCookies([{ ...cookie!, value: expiringCookie }]);
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: displayName })).toBeVisible();
  const renewed = unseal("session", (await page.context().cookies()).find((item) => item.name === "refind-session")?.value, key);
  expect(Boolean(renewed && renewed.refreshToken !== session!.refreshToken)).toBe(true);
  await signOut(page);
  await page.getByRole("link", { name: "Sign in", exact: true }).last().click();
  await page.getByRole("link", { name: /forgot password/i }).click();
  await page.locator("input[name=username]").fill(email);
  await page.locator('input[type="submit"], button[type="submit"]').click();
  const reset = await mailLink(email, verification.id);
  await page.goto(reset.url);
  await configurePassword(page, newPassword);
  if (!page.url().startsWith(web)) {
    await page.goto("/profile");
    await page.getByRole("link", { name: "Sign in", exact: true }).last().click();
    if (page.url().startsWith(issuer)) await login(page, email, newPassword);
  }
  await expect(page.getByRole("heading", { name: displayName })).toBeVisible();
  await signOut(page);

  const mobile = await browser.newContext();
  try {
    const native = await mobile.newPage();
    const verifier = randomBytes(32).toString("base64url");
    const state = randomBytes(24).toString("base64url");
    const nonce = randomBytes(24).toString("base64url");
    const redirect = "refindai://auth/callback";
    const auth = new URL(`${issuer}/protocol/openid-connect/auth`);
    auth.search = new URLSearchParams({
      client_id: "refind-mobile", scope: "openid email", response_type: "code", redirect_uri: redirect,
      state, nonce, code_challenge_method: "S256", code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    }).toString();
    await native.goto(auth.href);
    const callback = native.waitForResponse((response) => response.headers().location?.startsWith(redirect) ?? false);
    await login(native, email, newPassword);
    const url = new URL((await callback).headers().location);
    expect(url.searchParams.get("state") === state).toBe(true);
    const exchange = await request.post(`${issuer}/protocol/openid-connect/token`, { form: {
      grant_type: "authorization_code", client_id: "refind-mobile", code: url.searchParams.get("code")!,
      redirect_uri: redirect, code_verifier: verifier,
    } });
    expect(exchange.status()).toBe(200);
    const { access_token, id_token, refresh_token } = await exchange.json() as {
      access_token: string; id_token: string; refresh_token: string;
    };
    // Compare an allowlisted claim projection only. Never attach complete test tokens.
    const claims = JSON.parse(Buffer.from(access_token.split(".")[1], "base64url").toString("utf8"));
    expect({ type: claims.typ, client: claims.azp, verified: claims.email_verified, roles: claims.realm_access.roles }).toEqual({
      type: "Bearer", client: "refind-mobile", verified: true, roles: ["USER"],
    });
    const profile = await request.get(`${api}/api/v1/users/me`, { headers: { Authorization: `Bearer ${access_token}` } });
    expect(profile.status()).toBe(200);
    expect(await profile.json()).toEqual(webProfile);
    expect((await request.get(`${api}/api/v1/users/me`, { headers: { Authorization: `Bearer ${id_token}` } })).status()).toBe(401);
    expect((await request.patch(`${api}/api/v1/users/me`, {
      headers: { Authorization: `Bearer ${access_token}` },
      data: { display_name: displayName, roles: ["SUPER_ADMIN"] },
    })).status()).toBe(422);
    const refresh = { grant_type: "refresh_token", client_id: "refind-mobile", refresh_token };
    const rotated = await request.post(`${issuer}/protocol/openid-connect/token`, { form: refresh });
    expect(rotated.status()).toBe(200);
    expect((await rotated.json()).refresh_token !== refresh_token).toBe(true);
    expect((await request.post(`${issuer}/protocol/openid-connect/token`, { form: refresh })).status()).toBe(400);
  } finally {
    await mobile.close();
  }
});
