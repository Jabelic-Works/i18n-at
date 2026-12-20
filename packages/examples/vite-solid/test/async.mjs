import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { preview } from "vite";

test(
  "Solid keeps the current translation until the next place loads",
  { timeout: 30_000 },
  async (t) => {
    const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
    t.after(() => server.close());
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage();
    page.setDefaultTimeout(5_000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));

    // Hold the actual requests so assertions don't depend on the demo delay or CI speed.
    const english = Promise.withResolvers();
    const japanese = Promise.withResolvers();
    await page.route("**/places/en-US.txt", english.resolve, { times: 1 });
    await page.route("**/places/ja-JP.txt", japanese.resolve, { times: 1 });
    await page.goto(server.resolvedUrls.local[0], { waitUntil: "domcontentloaded" });

    const first = await english.promise;
    assert.equal(await page.getByRole("status").textContent(), "Loading your postcard…");
    await first.continue();
    await page.getByRole("heading", { name: "Greetings from Tokyo Bay!" }).waitFor();

    await page.getByRole("button", { name: "日本語" }).click();
    const next = await japanese.promise;
    assert.equal(await page.getByRole("heading").textContent(), "Greetings from Tokyo Bay!");
    assert.equal(await page.getByRole("status").textContent(), "Loading the next postcard…");
    assert.equal(await page.locator("html").getAttribute("lang"), "en-US");
    await next.continue();
    await page.getByRole("heading", { name: "東京湾からこんにちは！" }).waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "ja-JP");

    await page.route("**/places/zh-CN.txt", (route) => route.fulfill({ status: 503 }), {
      times: 1,
    });
    await page.getByRole("button", { name: "中文" }).click();
    await page.getByRole("button", { name: "重试" }).click();
    await page.getByRole("heading", { name: "来自东京湾的问候！" }).waitFor();
    assert.deepEqual(errors, []);
  },
);
