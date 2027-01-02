import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { serve } from "vitepress";

const remote = process.argv[2] === "--remote";
const hostname = "https://i18n-at-docs.jabelic.workers.dev";
const repository = "https://github.com/jabelic-works/i18n-at";
const dist = remote
  ? ".cloudflare/output/v1/workers/default/assets"
  : "docs/.vitepress/dist";
const read = (file) => readFileSync(`${dist}/${file}`, "utf8");
const files = readdirSync(dist, { recursive: true });
const pages = files.filter((file) => file.endsWith(".html") && file !== "404.html");
const sitemap = read("sitemap.xml");
const core = JSON.parse(readFileSync("packages/core/package.json", "utf8"));
const entryPoints = Object.keys(core.exports).map((path) => core.name + path.slice(1));

assert.match(read("_headers"), /X-Content-Type-Options: nosniff/);
for (const lang of ["", "ja-jp/"]) {
  for (const path of ["index", "introduction/why-co-location-scales", "api/core-functions"]) {
    assert(pages.includes(`${lang}${path}.html`), `Missing ${lang}${path}`);
  }
}

const preview = remote ? null : await serve({ root: "docs", port: 0 });
const origin = remote
  ? new URL(process.argv[3] ?? hostname).origin
  : `http://127.0.0.1:${preview.server.address().port}`;
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(10000);
  const errors = [];
  const assets = new Set();
  const pendingRedirects = new Set();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    const type = response.request().resourceType();
    if (!["stylesheet", "script", "font"].includes(type)) return;
    // Workers canonicalizes @localSearchIndex… to %40localSearchIndex….
    // Require a successful response for the same asset at the encoded URL.
    if (response.status() === 307 && response.headers().location) {
      const target = new URL(response.headers().location, response.url()).href;
      if (target !== response.url() && target === response.url().replace("@", "%40")) {
        pendingRedirects.add(target);
        return;
      }
    }
    if (!response.ok()) errors.push(`${response.status()} ${response.url()}`);
    else pendingRedirects.delete(response.url());
    if (remote && !response.headers()["cache-control"]?.includes("immutable")) {
      errors.push(`Missing immutable cache policy on ${response.url()}`);
    }
    assets.add(type);
  });

  const anchors = new Map();
  const links = [];
  for (const file of pages) {
    const path = "/" + file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
    const response = await page.goto(path);
    assert.equal(response.status(), 200, path);
    assert.equal(page.url(), origin + path);
    assert((await response.text()) === read(file), `Unexpected build at ${path}`);
    if (remote) {
      assert.equal(response.headers()["x-frame-options"], "DENY");
      assert.match(response.headers()["cache-control"], /max-age=0/);
    }

    const ja = path.startsWith("/ja-jp/");
    const home = ja ? "/ja-jp/" : "/";
    if (path === home + "api-reference") {
      const imports = await page.locator(".vp-doc table a code").allTextContents();
      for (const name of entryPoints) {
        assert(imports.includes(name), `Missing API link for ${name} at ${path}`);
      }
      for (const adapter of ["client-functions", "vue", "solid"]) {
        const href = home + "api/" + adapter;
        assert(await page.locator(`.VPSidebar a[href="${href}"]`).count(), `Missing sidebar link to ${href}`);
      }
    }
    assert.equal(await page.locator("html").getAttribute("lang"), ja ? "ja-JP" : "en-US");
    assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"), hostname + path);
    assert(sitemap.includes(`<loc>${hostname}${path}</loc>`), `Missing sitemap entry for ${path}`);
    assert.equal(await page.locator('header a[aria-label="github"]').first().getAttribute("href"), repository);
    if (file !== "index.html") {
      const edit = page.locator("a.edit-link-button");
      assert.equal(await edit.getAttribute("href"), `${repository}/edit/main/docs/${file.replace(/\.html$/, ".md")}`);
      assert.equal((await edit.innerText()).trim(), ja ? "GitHubでこのページを編集" : "Edit this page on GitHub");
    }

    anchors.set(path, new Set(await page.locator("[id]").evaluateAll((nodes) => nodes.map((el) => el.id))));
    const hrefs = await page.locator("a[href]").evaluateAll((nodes) => nodes.map((el) => el.href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin === origin) links.push({ path, url });
    }
  }
  for (const { path, url } of links) {
    const ids = anchors.get(url.pathname);
    assert(ids || files.includes(url.pathname.slice(1)), `Broken link from ${path} to ${url.href}`);
    if (url.hash && ids) {
      assert(ids.has(decodeURIComponent(url.hash.slice(1))), `Missing anchor from ${path} to ${url.href}`);
    }
  }
  console.log(`${pages.length} pages and ${links.length} internal links verified at ${origin}`);

  for (const [home, term] of [["/", "Why Co-location Scales"], ["/ja-jp/", "コロケーション"]]) {
    await page.goto(home);
    const nav = page.locator("header");
    for (const [label, target] of [
      ["ICU MessageFormat", "essentials/message-format-syntax#icu-messageformat-1"],
      ["MF2", "essentials/message-format-syntax#messageformat-2"],
      [home === "/" ? "Guide" : "ガイド", "essentials/getting-started"],
      ["API", "api-reference"],
    ]) {
      const link = nav.getByRole("link", { name: label, exact: true });
      assert.equal(await link.getAttribute("href"), home + target);
      await link.click();
      await page.waitForURL(origin + home + target);
    }

    await page.goto(home);
    await page.locator(".VPNavBarSearchButton").click();
    await page.locator('input[type="search"]').fill(term);
    const guide = home + "introduction/why-co-location-scales";
    await page.locator(`a.result[href^="${guide}"]`).first().click();
    await page.waitForURL((url) => url.pathname === guide);
    assert.equal((await page.reload()).status(), 200);
    assert((await page.locator("h1").first().innerText()).includes(term));
  }
  assert.equal((await page.goto("/missing-docs-page")).status(), 404);
  assert.equal(await page.locator(".NotFound .code").innerText(), "404");
  assert.deepEqual(assets, new Set(["stylesheet", "script", "font"]));
  assert.deepEqual(errors, []);
  assert.equal(pendingRedirects.size, 0, `Unresolved asset redirects: ${[...pendingRedirects]}`);
  console.log("Header navigation, search, reload, 404, CSS, JavaScript and fonts verified");
} finally {
  await browser?.close();
  preview?.server.close();
}
