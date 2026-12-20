import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { test } from "node:test";

async function listen(output) {
  for await (const line of createInterface({ input: output })) {
    const url = line.match(/^Listening on (http:\/\/127\.0\.0\.1:\d+)/);
    if (url) return url[1];
  }
  throw new Error("Nuxt exited before it started listening");
}

test("Nuxt serves the requested locale in the initial HTML", { timeout: 30_000 }, async (t) => {
  const server = spawn(process.execPath, [".output/server/index.mjs"], {
    env: { ...process.env, NITRO_HOST: "127.0.0.1", NITRO_PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => server.kill());
  const url = await listen(server.stdout);

  const root = await fetch(url, { redirect: "manual" });
  assert.equal(root.status, 307);
  assert.equal(root.headers.get("location"), "/en-US");

  const greetings = {
    "en-US": "Welcome, Developer!",
    "ja-JP": "Developer さん、ようこそ！",
    "zh-CN": "欢迎，Developer！",
  };
  await Promise.all(
    Object.entries(greetings).map(async ([locale, greeting]) => {
      const response = await fetch(`${url}/${locale}`, { redirect: "manual" });
      assert.equal(response.status, 200, locale);
      const html = await response.text();
      assert.equal(html.match(/<html\b[^>]*\blang="([^"]+)"/)?.[1], locale);
      assert.equal(html.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1], greeting);
    }),
  );

  const unknown = await fetch(`${url}/fr-FR`, { redirect: "manual" });
  assert.equal(unknown.status, 404);
});
