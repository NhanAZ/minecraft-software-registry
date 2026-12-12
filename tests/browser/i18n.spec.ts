import { expect, test } from "@playwright/test";

test.describe("localized static pages", () => {
  for (const locale of ["en", "vi"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`${locale} locale renders without overflow in ${theme} mode across desktop, tablet, and mobile`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
        for (const viewport of [{ width: 1365, height: 900 }, { width: 820, height: 900 }, { width: 390, height: 844 }]) {
          await page.setViewportSize(viewport);
          await page.goto(`${locale}/explore/`);
          const html = page.locator("html");
          await expect(html).toHaveAttribute("lang", locale);
          await expect(html).toHaveCSS("color-scheme", theme);
          await expect(page.locator("main h1")).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth), `${locale} ${theme} ${viewport.width}px`).toBeLessThanOrEqual(viewport.width);
        }
      });
    }
  }

  test("switcher exposes the selected language and keeps the page state", async ({ page }) => {
    await page.goto("en/explore/?edition=bedrock&page=2#main-content");
    const switcher = page.getByRole("button", { name: "Language: English" });
    await expect(switcher).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await switcher.press("Enter");
    const english = page.getByRole("menuitemradio", { name: "English", exact: true });
    const vietnamese = page.getByRole("menuitemradio", { name: "Tiếng Việt", exact: true });
    await expect(english).toHaveAttribute("aria-checked", "true");
    await expect(vietnamese).toHaveAttribute("aria-checked", "false");
    await vietnamese.click();

    await expect(page).toHaveURL(/\/vi\/explore\/\?edition=bedrock&page=2#main-content$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.getByRole("searchbox")).toBeVisible();
    await expect(page.getByRole("combobox", { name: "Phiên bản", exact: true })).toHaveText(/Bedrock/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/vi\/explore\/$/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/en\/explore\/$/);
    await expect(page.locator('link[rel="alternate"][hreflang="vi"]')).toHaveAttribute("href", /\/vi\/explore\/$/);
    expect(await page.evaluate(() => localStorage.getItem("registry-locale"))).toBe("vi");

    await page.goto("en/software/paper/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Paper" })).toBeVisible();
  });

  test("saved language chooses the root entry while explicit locales remain authoritative", async ({ page }) => {
    await page.goto("en/");
    await page.evaluate(() => localStorage.setItem("registry-locale", "vi"));
    await page.goto("./");
    await expect(page).toHaveURL(/\/vi\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await page.goto("en/");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("localized detail, archive, rankings, and refresh routes are directly available", async ({ page }) => {
    for (const path of ["vi/archive/", "vi/rankings/", "vi/open-data/"]) {
      const response = await page.goto(path);
      expect(response?.ok(), path).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", "vi");
      await expect(page.locator("main h1")).toBeVisible();
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    }

    const detail = await page.goto("vi/software/axolotl-pm/");
    expect(detail?.ok()).toBe(true);
    await expect(page.locator("html")).toHaveAttribute("lang", "vi");
    await expect(page.locator(".meta-section[aria-labelledby='listing'] p").nth(1)).toContainText("được đưa vào danh mục");
    await expect(page.locator("#lifecycle-title + .record-status + p")).toContainText("Tài liệu di chuyển chính thức");
    await expect(page.locator("section[aria-labelledby='lineage-title'] .ruled-list li p").first()).toContainText("tiếp tục dự án");

    await page.goto("vi/software/paper/");
    // The local snapshot may have no collected metrics, so the valid status varies by build.
    await expect(page.locator("section[aria-labelledby='score-title'] > p").nth(1)).toHaveText(/^(Đủ điều kiện xếp hạng|Được xếp hạng tạm thời|Chưa được xếp hạng|Không áp dụng)/);
  });
});
