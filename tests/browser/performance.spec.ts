import { expect, test } from "@playwright/test";

type Metrics = { lcp: number; cls: number; events: number[] };

declare global {
  interface Window { registryLabMetrics: Metrics }
}

test("sample mobile Core Web Vitals on the project-site artifact", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "chromium-project", "Throttling uses the Chromium devtools protocol.");
  await page.setViewportSize({ width: 390, height: 844 });

  const session = await context.newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await session.send("Network.enable");
  await session.send("Network.setCacheDisabled", { cacheDisabled: true });
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 1_600_000 / 8,
    uploadThroughput: 750_000 / 8,
  });
  await page.addInitScript(() => {
    const metrics: Metrics = { lcp: 0, cls: 0, events: [] };
    let sessionStart = 0;
    let lastShift = 0;
    let sessionScore = 0;
    const observe = (type: string, callback: (entries: PerformanceEntry[]) => void, options = {}) => {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) return;
      new PerformanceObserver((list) => callback(list.getEntries())).observe({ type, buffered: true, ...options });
    };
    observe("largest-contentful-paint", (entries) => {
      metrics.lcp = entries.at(-1)?.startTime ?? metrics.lcp;
    });
    observe("layout-shift", (entries) => {
      for (const raw of entries) {
        const entry = raw as PerformanceEntry & { hadRecentInput: boolean; value: number };
        if (entry.hadRecentInput) continue;
        if (entry.startTime - lastShift > 1000 || entry.startTime - sessionStart > 5000) {
          sessionStart = entry.startTime;
          sessionScore = 0;
        }
        lastShift = entry.startTime;
        sessionScore += entry.value;
        metrics.cls = Math.max(metrics.cls, sessionScore);
      }
    });
    observe("event", (entries) => {
      for (const raw of entries) {
        const entry = raw as PerformanceEventTiming;
        if (entry.interactionId) metrics.events.push(entry.duration);
      }
    }, { durationThreshold: 16 });
    window.registryLabMetrics = metrics;
  });

  const samples: Array<{ path: string; lcp: number; cls: number; longestReportedInteraction: number | null }> = [];
  for (const path of ["./", "explore/", "software/geyser/"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    const read = () => page.evaluate(() => window.registryLabMetrics);
    await expect.poll(async () => (await read()).lcp).toBeGreaterThan(0);
    if (path === "explore/") {
      await page.getByRole("searchbox").pressSequentially("geysermc");
      await expect(page.getByRole("main").getByRole("link", { name: "Geyser", exact: true })).toBeVisible();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    }
    const metrics = await read();
    const interaction = metrics.events.length ? Math.max(...metrics.events) : null;
    samples.push({ path, lcp: Math.round(metrics.lcp), cls: metrics.cls, longestReportedInteraction: interaction });
    expect(metrics.lcp, path).toBeLessThanOrEqual(2500);
    expect(metrics.cls, path).toBeLessThanOrEqual(0.1);
    if (interaction !== null) expect(interaction, path).toBeLessThanOrEqual(200);
  }
  console.log(JSON.stringify({ mobileLabSamples: samples }));
});
