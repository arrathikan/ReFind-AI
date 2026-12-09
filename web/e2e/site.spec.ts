import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const title = "Lost something? Let's find it.";

async function screenshot(page: Page, name: string) {
  const dir = process.env.REFIND_SCREENSHOT_DIR;
  if (dir) {
    await mkdir(dir, { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(dir, name), fullPage: true, animations: "disabled" });
  }
}

test("homepage loads, prioritizes artwork, and supports keyboard skip navigation", async ({ page }) => {
  const errors: string[] = [];
  const outsideRequests: string[] = [];
  page.on("request", (request) => {
    const origin = new URL(request.url()).origin;
    if (origin !== "http://127.0.0.1:3178") {
      outsideRequests.push(origin);
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  const response = await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const art = page.getByRole("img", { name: /keys, an earbud case/i });
  await expect(art).toHaveAttribute("fetchpriority", "high");
  await expect.poll(() => art.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await screenshot(page, "refind-desktop.png");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("heading", { level: 1 }).evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(errors).toEqual([]);
  expect(outsideRequests).toEqual([]);
});

test("public navigation and footer reach the identified pages", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });

  for (const [label, route, heading] of [
    ["About", "/about", "About ReFind AI"],
    ["How It Works", "/how-it-works", "How It Works"],
    ["Search", "/search", "Search for an item"],
    ["Download App", "/download", "Download the ReFind AI app"],
  ]) {
    await nav.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(route);
    await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
  }

  await expect(page.getByRole("list", { name: "Mobile app availability" }).getByText("Coming Soon")).toHaveCount(2);
  await expect(page.getByRole("list", { name: "Mobile app availability" }).getByRole("link")).toHaveCount(0);
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page).toHaveURL("/privacy");
  await expect(page.getByText(/finalized production privacy policy is not yet available/)).toBeVisible();
  await page.getByRole("contentinfo").getByRole("link", { name: "Contact", exact: true }).click();
  await expect(page).toHaveURL("/contact");
});

test("lost and found actions route to safe placeholders", async ({ page }) => {
  for (const [label, route] of [["Report Lost Item", "/report/lost"], ["Report Found Item", "/report/found"]]) {
    await page.goto("/");
    await page.getByRole("link", { name: label, exact: true }).click();
    await expect(page).toHaveURL(route);
    await expect(page.getByRole("heading", { name: "In development" })).toBeVisible();
    await expect(page.locator("form, input, textarea")).toHaveCount(0);
  }
});

test("backend outage keeps the site browsable and hides internal details", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.getByRole("status")).toHaveText(/live service checks are temporarily unavailable/i);
  await expect(page.getByText(/127\.0\.0\.1|exception|ECONNREFUSED/)).toHaveCount(0);
  await page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

test("mobile navigation opens, light dismisses via Escape, and allows navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await screenshot(page, "refind-mobile.png");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const trigger = nav.getByRole("button", { name: "Menu" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(nav.getByRole("link", { name: "About" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(nav.getByRole("link", { name: "About" })).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await nav.getByRole("link", { name: "Download App" }).click();
  await expect(page).toHaveURL("/download");
  await expect(nav.getByRole("link", { name: "Download App" })).toHaveCount(0);
});

test("desktop, tablet, and narrow mobile fit the viewport and are accessible", async ({ page }) => {
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole("link", { name: "Report Lost Item" })).toBeVisible();
  }
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(results.violations).toEqual([]);
});

test("unknown pages return a branded 404 with a route home", async ({ page }) => {
  const response = await page.goto("/unknown-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Go to homepage" }).click();
  await expect(page).toHaveURL("/");
});
