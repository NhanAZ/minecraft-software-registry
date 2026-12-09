import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const publicPages = [
  "./", "explore/", "software/geyser/", "software/paper/", "archive/", "rankings/",
  "compare/", "scoring/", "open-data/", "about/", "policies/", "licenses/",
];

test("public HTML, static assets, and machine-readable routes resolve", async ({ page, request, baseURL }) => {
  const errors: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  page.on("request", (entry) => {
    if (!entry.url().startsWith(origin + "/")) errors.push(`External request ${entry.url()}`);
  });

  for (const path of publicPages) {
    const result = await page.goto(path);
    expect(result?.ok(), path).toBe(true);
    await expect(page.locator("main h1"), path).toHaveCount(1);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const unlocalized = path.replace(/^\.\//, "");
    expect(new URL(canonical!).pathname, path).toBe(new URL(`en/${unlocalized}`, baseURL).pathname);
  }
  expect(errors).toEqual([]);

  await page.goto("./");
  expect(await page.locator('link[rel="manifest"]').getAttribute("href")).toMatch(/site\.webmanifest$/);
  expect(await page.locator('link[rel="icon"]').count()).toBeGreaterThanOrEqual(3);

  const manifestResponse = await request.get("api/v1/manifest.json");
  const manifest = await manifestResponse.json();
  expect(manifest.build.basePath).toBe(new URL(baseURL!).pathname.replace(/\/$/, "") || "/");

  for (const path of [
    "api/v1/index.json", "api/v1/search-index.json", "api/v1/statistics.json",
    "api/v1/metrics-state.json", "api/v1/leaderboards.json", "api/v1/review-candidates.json",
    "api/v1/software/geyser.json", "api/v1/rankings/basic-v1.json", "api/v1/rankings/basic-v2.json",
    "api/v1/schemas/software.schema.json", "api/v1/taxonomy/editions.json",
    "licenses/MIT.txt", "licenses/CC0-1.0.txt", "licenses/CC-BY-4.0.txt", "licenses/OREUI-MPL-2.0.txt",
    "favicon.ico", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png",
    "android-chrome-192x192.png", "android-chrome-512x512.png", "android-chrome-512x512-maskable.png",
    "site.webmanifest",
    "llms.txt", "robots.txt", "sitemap.xml", "404.html",
  ]) {
    const result = await request.get(path);
    expect(result.ok(), path).toBe(true);
  }
  const sitemap = await (await request.get("sitemap.xml")).text();
  const prefix = new URL(baseURL!).pathname;
  expect(sitemap).toContain(`${prefix}en/software/geyser/`);
  expect(sitemap).toContain(`${prefix}vi/licenses/`);
});

test("directory restores a shared alias query and combined filters", async ({ page }) => {
  await page.goto("explore/?q=GeyserMC&edition=bedrock&category=protocol-bridge&lifecycle=active&sort=stars%3Adescending&page=100");
  const search = page.getByRole("searchbox");
  await expect(search).toHaveValue(/geysermc/i);
  await expect(page.getByRole("main").getByRole("link", { name: "Geyser", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Paper", exact: true })).toBeHidden();

  await search.fill("no-such-project-3927");
  await expect(page.getByText(/no (matching|software)/i).first()).toBeVisible();
  await expect(page).toHaveURL(/q=no-such-project-3927/);
  await page.reload();
  await expect(search).toHaveValue("no-such-project-3927");
  await page.getByRole("button", { name: /clear (all |your )?filters/i }).first().click();
  await expect(search).toHaveValue("");
  await expect(page).toHaveURL(/sort=stars%3Adescending/);

  await page.goto("explore/");
  await page.getByRole("button", { name: /next/i }).click();
  await expect(page.getByText(/^\d+ software records\.$/)).toBeFocused();
  await expect(page).toHaveURL(/page=2/);
  await page.reload();
  await expect(page).toHaveURL(/page=2/);
});

test("record evidence, archive scopes, and board fragments remain available", async ({ page }) => {
  await page.goto("software/geyser/");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Geyser" })).toBeVisible();
  await expect(main.getByRole("link", { name: /json/i }).first()).toHaveAttribute("href", /api\/v1\/software\/geyser\.json$/);
  await expect(main.locator('a[href="https://github.com/GeyserMC/Geyser"]').first()).toBeVisible();
  await expect(main.getByRole("heading", { name: /compatibility/i })).toBeVisible();

  await page.goto("archive/?lifecycle=all&q=geyser");
  await expect(main.getByRole("link", { name: "Geyser", exact: true })).toBeVisible();
  await page.goto("archive/?lifecycle=archive&q=geyser");
  await expect(main.getByRole("link", { name: "Geyser", exact: true })).toBeHidden();

  await page.goto("rankings/?edition=java#downloads-board");
  await expect(page).toHaveURL(/#downloads-board$/);
  for (const id of ["basic", "popularity", "developmentActivity", "downloads", "trending"]) {
    await expect(page.locator(`#${id}-board`)).toBeAttached();
  }
});

test("registry content is available with JavaScript disabled", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto("explore/");
    await expect(page.getByRole("link", { name: "Geyser", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Geyser", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Geyser", level: 1 })).toBeVisible();
    await page.goto("archive/");
    await expect(page.locator('main tr:not([hidden]) a[href*="/software/"]').first()).toBeVisible();
    await page.goto("open-data/");
    const disclosure = page.getByText("Records by primary category", { exact: true });
    await disclosure.press("Enter");
    await expect(disclosure.locator("..")).toHaveAttribute("open", "");
  } finally {
    await page.close();
  }
});

test("keyboard focus can bypass navigation to the content", async ({ page }) => {
  await page.goto("./");
  // The static root chooses a locale with a client-side redirect; wait for its final document before testing focus.
  await page.waitForURL(/\/(?:en|vi)\/?$/);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to (main )?content/i });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("mobile routes reflow without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  for (const path of publicPages) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(320);
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`axe scans public pages in ${theme} mode`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "chromium-project", "Run the full static accessibility scan once per theme.");
    await page.emulateMedia({ colorScheme: theme });
    for (const path of publicPages) {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations.map(({ id, nodes }) => ({ id, elements: nodes.map(({ target }) => target) })), path).toEqual([]);
    }
  });
}

test("theme follows system, persists, and synchronizes across tabs", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, colorScheme: "light" });
  try {
    const first = await context.newPage();
    const second = await context.newPage();
    await first.goto("./");
    await second.goto("explore/");
    const control = first.getByRole("button", { name: /^Theme:/ });
    await expect(first.locator("astro-island[ssr]")).toHaveCount(0);
    const radio = (name: string) => first.getByRole("menuitemradio", { name, exact: true });
    const root = first.locator("html");
    await expect(control).toHaveText("System");
    await expect(root).toHaveCSS("color-scheme", "light");
    await first.emulateMedia({ colorScheme: "dark" });
    await expect(root).toHaveCSS("color-scheme", "dark");

    await control.press("Enter");
    await radio("Light").click();
    await expect(root).toHaveAttribute("data-theme", "light");
    await expect(second.locator("html")).toHaveAttribute("data-theme", "light");
    await first.goto("software/geyser/", { waitUntil: "domcontentloaded" });
    await expect(root).toHaveCSS("color-scheme", "light");
    await expect(control).toHaveText("Light");

    await control.press("Enter");
    await radio("Dark").click();
    await first.reload();
    await expect(root).toHaveAttribute("data-theme", "dark");
    await expect(control).toHaveText("Dark");
    await control.press("Enter");
    await radio("System").click();
    await expect(root).not.toHaveAttribute("data-theme", /.+/);
    await expect(root).toHaveCSS("color-scheme", "dark");
  } finally {
    await context.close();
  }
});

test("compare restores and validates shareable selections", async ({ page }) => {
  await page.goto("compare/?id=paper&id=geyser");
  await page.setViewportSize({ width: 390, height: 900 });
  const first = page.getByRole("combobox", { name: "Software 1", exact: true });
  const second = page.getByRole("combobox", { name: "Software 2", exact: true });
  await expect(first).toHaveText("Paper");
  await expect(second).toHaveText("Geyser");
  const matrix = page.getByRole("table");
  await expect(matrix.getByRole("link", { name: "Paper", exact: true })).toBeVisible();
  const region = page.getByRole("region", { name: "Software comparison" });
  expect(await region.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await expect(matrix.getByRole("link", { name: "Geyser", exact: true })).toBeVisible();

  await second.click();
  await page.getByRole("option", { name: "Paper", exact: true }).click();
  await page.getByRole("button", { name: "Compare software" }).click();
  await expect(page.getByText(/distinct|duplicate|different/i).last()).toBeVisible();

  await page.goto("software/paper/");
  await page.getByRole("main").getByRole("link", { name: /compare/i }).click();
  await expect(first).toHaveText("Paper");
  await second.click();
  await page.getByRole("option", { name: "Geyser", exact: true }).click();
  await page.getByRole("button", { name: "Compare software" }).click();
  await expect(page).toHaveURL(/id=paper.*id=geyser/);
  await expect(matrix.getByRole("link", { name: "Geyser", exact: true })).toBeVisible();
});

test("nonempty rankings preserve pagination independently when a snapshot is present", async ({ page, request }) => {
  const data = await (await request.get("api/v1/leaderboards.json")).json();
  test.skip(data.popularity.eligibleCount <= 15 || data.downloads.eligibleCount <= 15, "The built snapshot has too few entries to paginate both boards.");
  await page.goto("rankings/?popularityPage=2#downloads-board");
  const popularity = page.locator("#popularity-board");
  const downloads = page.locator("#downloads-board");
  await expect(popularity.getByText(/page 2 of/i)).toBeVisible();
  await expect(downloads.getByText(/page 1 of/i)).toBeVisible();
  await downloads.getByRole("button", { name: "Next" }).click();
  await expect(page).toHaveURL(/popularityPage=2.*downloadsPage=2#downloads-board$/);
  await page.reload();
  await expect(popularity.getByText(/page 2 of/i)).toBeVisible();
  await expect(downloads.getByText(/page 2 of/i)).toBeVisible();
  await page.getByRole("combobox", { name: "Primary edition" }).click();
  await page.getByRole("option", { name: /^Java/ }).click();
  await expect(page).toHaveURL(/edition=java#downloads-board$/);
});
