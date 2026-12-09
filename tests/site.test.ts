import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveSiteConfig, sitePath } from "../scripts/lib/site.ts";

test("an empty BASE_PATH environment value does not hide a project Pages path", () => {
  const site = resolveSiteConfig({ GITHUB_REPOSITORY: "NhanAZ/minecraft-software-registry", BASE_PATH: "", SITE_URL: "" });
  assert.equal(site.basePath, "/minecraft-software-registry");
  assert.equal(site.siteUrl, "https://nhanaz.github.io");
});

test("an explicit project Pages path is used for generated internal links", () => {
  const site = resolveSiteConfig({ GITHUB_REPOSITORY: "NhanAZ/minecraft-software-registry", BASE_PATH: "/docs/registry/", SITE_URL: "" });
  assert.equal(site.basePath, "/docs/registry");
  assert.equal(sitePath("api/v1/manifest.json", site.basePath), "/docs/registry/api/v1/manifest.json");
});

test("user Pages sites use the root path when BASE_PATH is unset", () => {
  const site = resolveSiteConfig({ GITHUB_REPOSITORY: "NhanAZ/nhanaz.github.io", BASE_PATH: "", SITE_URL: "" });
  assert.equal(site.basePath, "/");
});
