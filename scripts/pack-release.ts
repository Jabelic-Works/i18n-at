import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inspectTarball, manifests, metadata, publicationState, releaseManifest, sourceCommit } from "./release.ts";

const [destination, version = manifests(".").core.version] = process.argv.slice(2);
assert(destination, "Provide an output directory for the npm tarball");
const output = path.resolve(destination);
const sha = sourceCommit(version, process.cwd());
const source = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-at-source-"));
const run = (program: string, args: string[], cwd = source) =>
  execFileSync(program, args, { cwd, stdio: "inherit" });

fs.mkdirSync(output, { recursive: true });
run("git", ["worktree", "add", "--detach", source, sha], process.cwd());
try {
  assert.equal(manifests(source).core.version, version, "Tag version mismatch");
  run("pnpm", ["install", "--frozen-lockfile", "--ignore-scripts", "--filter", "i18n-at"]);
  run("pnpm", ["--filter", "i18n-at", "typecheck"]);
  run("pnpm", ["--filter", "i18n-at", "test", "--run"]);
  run("pnpm", ["--filter", "i18n-at", "build"]);
  const core = path.join(source, "packages/core");
  const file = path.join(core, "package.json");
  const original = fs.readFileSync(file, "utf8");
  const manifest = releaseManifest(original);
  try {
    if (manifest !== original) fs.writeFileSync(file, manifest);
    run("npm", ["pack", "--ignore-scripts", "--pack-destination", output], core);
  } finally {
    if (manifest !== original) fs.writeFileSync(file, original);
  }
} finally {
  run("git", ["worktree", "remove", source], process.cwd());
}

const file = path.join(output, `i18n-at-${version}.tgz`);
const integrity = inspectTarball(file, version);
const state = publicationState(await metadata(), version, integrity);
if (state === "publish") {
  run("npm", ["publish", file, "--dry-run", "--ignore-scripts", "--access", "public",
    "--registry=https://registry.npmjs.org/"], process.cwd());
}
const result = `sha=${sha}\nintegrity=${integrity}\nstate=${state}\n`;
console.log(result);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, result);
