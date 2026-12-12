import { defineConfig, devices } from "@playwright/test";

const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1] ?? "registry-smoke";
const browserPort = process.env.REGISTRY_BROWSER_PORT ?? "4321";
const root = `http://127.0.0.1:${browserPort}/`;
const project = `${root}${repoName}/`;

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  outputDir: "test-results",
  use: { trace: "retain-on-failure" },
  webServer: {
    command: "node --experimental-strip-types tests/browser/serve-static.ts",
    url: root,
    reuseExistingServer: false,
  },
  projects: [
    { name: "chromium-root", use: { ...devices["Desktop Chrome"], baseURL: root } },
    { name: "chromium-project", use: { ...devices["Desktop Chrome"], baseURL: project } },
    { name: "firefox-project", use: { ...devices["Desktop Firefox"], baseURL: project } },
    { name: "webkit-project", use: { ...devices["Desktop Safari"], baseURL: project } },
  ],
});
