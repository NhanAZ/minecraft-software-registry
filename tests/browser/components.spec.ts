import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  test(`component interactions and screenshots in ${theme}`, async ({ page }, info) => {
    test.skip(info.project.name !== "chromium-project", "Visual baselines use Chromium at the project base path.");
    await page.setViewportSize({ width: 1000, height: 820 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("components/");
    await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
    const shot = async (state: string) => expect(page).toHaveScreenshot(`${theme}-${state}.png`, { animations: "disabled", maxDiffPixelRatio: 0.002 });
    const axe = async () => {
      const report = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(report.violations.map(({ id, nodes }) => ({ id, elements: nodes.map(({ target }) => target) }))).toEqual([]);
    };
    await axe();
    const alertDescription = page.locator('[data-slot="alert-description"]');
    expect((await alertDescription.boundingBox())?.height).toBeLessThan(50);
    await shot("default");
    const primary = page.getByRole("button", { name: "Primary action" });
    const restingBackground = await primary.evaluate((button) => getComputedStyle(button).backgroundColor);
    await primary.hover();
    await expect.poll(() => primary.evaluate((button) => getComputedStyle(button).backgroundColor)).not.toBe(restingBackground);
    await shot("hover");
    await page.mouse.down();
    await shot("active");
    await page.mouse.up();
    await expect(page.getByRole("button", { name: "Disabled action" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Loading" })).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("textbox", { name: "Invalid search" })).toHaveAttribute("aria-invalid", "true");

    const themeButton = page.getByRole("button", { name: /^Theme:/ });
    await themeButton.press("Enter");
    await expect(page.getByRole("menuitemradio", { name: "System" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("menuitemradio", { name: "System" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitemradio", { name: "Light" })).toBeFocused();
    await shot("theme-menu");
    await page.keyboard.press("Escape");
    await expect(themeButton).toBeFocused();
    await shot("focus");

    const select = page.getByRole("combobox", { name: "Edition", exact: true });
    await select.press("Enter");
    const allEditions = page.getByRole("option", { name: "All editions" });
    await expect(allEditions).toHaveAttribute("aria-selected", "true");
    await expect(allEditions).toBeFocused();
    await expect(page.getByRole("option", { name: "Unavailable" })).toBeDisabled();
    await shot("select-menu");
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: "Java Edition" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(select).toHaveText("Java Edition");

    const dialog = page.getByRole("button", { name: "Open dialog" });
    await dialog.press("Enter");
    await expect(page.getByRole("dialog", { name: "Registry sources" })).toBeVisible();
    expect((await page.getByRole("dialog", { name: "Registry sources" }).boundingBox())?.height).toBeLessThan(200);
    await axe();
    await shot("dialog");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeFocused();

    const popover = page.getByRole("button", { name: "Open popover" });
    await popover.click();
    await expect(page.getByRole("dialog", { name: "Snapshot information" })).toBeVisible();
    await shot("popover");
    await page.keyboard.press("Escape");
    await expect(popover).toBeFocused();

    const tooltip = page.getByRole("button", { name: "Show tooltip" });
    await tooltip.hover();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await shot("tooltip");
    await page.mouse.move(0, 0);
    const checkbox = page.getByRole("checkbox", { name: "Include historical records" });
    await checkbox.press("Space");
    await expect(checkbox).toBeChecked();
    const toggle = page.getByRole("switch", { name: "Show observations" });
    await toggle.press("Space");
    await expect(toggle).toBeChecked();
    const summary = page.getByRole("tab", { name: "Summary" });
    await summary.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Evidence" })).toBeFocused();
    await expect(page.getByRole("tabpanel")).toHaveText("Sources support individual claims.");
    await page.getByText("Disclosure", { exact: true }).click();
    await expect(page.getByText(/Supplementary content/)).toBeVisible();
    await shot("selected");
  });

  test(`production controls on mobile in ${theme}`, async ({ page }, info) => {
    test.skip(info.project.name !== "chromium-project", "Visual baselines use Chromium at the project base path.");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("explore/");
    await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
    const form = page.getByRole("form", { name: "Search and filter software" });
    const edition = form.getByRole("combobox", { name: "Edition", exact: true });
    await edition.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page).toHaveScreenshot(`${theme}-mobile-explore-menu.png`, { animations: "disabled", maxDiffPixelRatio: 0.002 });
    await page.getByRole("option", { name: /^Java/ }).click();
    await expect(page).toHaveURL(/edition=java/);
    await form.getByText("More filters", { exact: false }).click();
    await expect(form.getByRole("combobox", { name: "Language" })).toBeVisible();
    await form.getByRole("button", { name: "Clear filters" }).click();
    await expect(page).not.toHaveURL(/edition=java/);
    await page.goto("compare/?id=paper&id=geyser");
    await expect(page.getByRole("table")).toBeVisible();
    await page.getByRole("button", { name: "Clear selection" }).click();
    await page.getByRole("button", { name: "Compare software", exact: true }).click();
    await expect(page.getByRole("alert")).toHaveText("Choose at least two records.");
    await expect(page).toHaveScreenshot(`${theme}-mobile-compare-error.png`, { animations: "disabled", maxDiffPixelRatio: 0.002 });
  });
}
