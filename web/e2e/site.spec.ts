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

test("keyboard and the full card surface open the report placeholders", async ({ page }) => {
  for (const [label, route] of [["Report Lost Item", "/report/lost"], ["Report Found Item", "/report/found"]]) {
    await page.goto("/");
    const card = page.getByRole("link", { name: label, exact: true });
    await expect(card).toBeVisible();
    if (route.endsWith("lost")) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      await expect(card).toBeFocused();
      await expect(card).toHaveCSS("outline-style", "solid");
      await page.keyboard.press("Enter");
    } else {
      const bounds = (await card.boundingBox())!;
      await card.hover({ position: { x: bounds.width - 8, y: bounds.height - 8 } });
      await expect(card).toHaveCSS("background-color", "rgb(222, 242, 231)");
      await card.click({ position: { x: bounds.width - 8, y: bounds.height - 8 } });
    }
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

for (const colorScheme of ["light", "dark"] as const) {
  test(`reports fit desktop, tablet and mobile in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const [device, width, height] of [
      ["desktop", 1440, 900], ["tablet", 768, 900], ["mobile", 390, 844], ["narrow", 320, 740],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      const reports = page.getByRole("list", { name: "Reporting options" });
      const lost = reports.getByRole("link", { name: "Report Lost Item", exact: true });
      const found = reports.getByRole("link", { name: "Report Found Item", exact: true });
      await expect(lost).toHaveCSS("background-color", colorScheme === "light" ? "rgb(238, 247, 217)" : "rgb(221, 236, 186)");
      await expect(found).toHaveCSS("background-color", colorScheme === "light" ? "rgb(232, 247, 239)" : "rgb(27, 48, 39)");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const first = (await lost.boundingBox())!;
      const second = (await found.boundingBox())!;
      if (device === "narrow") {
        expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      } else {
        expect(first.y).toBe(second.y);
        expect(first.height).toBe(second.height);
        expect(first.width).toBeCloseTo(second.width, 0);
        expect(second.y + second.height).toBeLessThan(height);
      }
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(results.violations).toEqual([]);
      await screenshot(page, `report-${device}-${colorScheme}.png`);
    }
  });
}

test("report cards reflow with double-sized browser text", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const lost = page.getByRole("link", { name: "Report Lost Item" });
  const found = page.getByRole("link", { name: "Report Found Item" });
  await expect(lost).toBeVisible();
  await expect(found).toBeVisible();
  const first = (await lost.boundingBox())!;
  const second = (await found.boundingBox())!;
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  for (const card of [lost, found]) {
    expect(await card.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  }
});

test("unknown pages return a branded 404 with a route home", async ({ page }) => {
  const response = await page.goto("/unknown-page");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Go to homepage" }).click();
  await expect(page).toHaveURL("/");
});
