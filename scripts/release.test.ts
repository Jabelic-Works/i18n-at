import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compare, nextVersion, metadata, publicationState, manifests, releaseManifest, sourceCommit } from "./release.ts";

function fixture(t: TestContext) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "release-test-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, "packages/core"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "package.json"), '{"private":true,"version":"0.3.1"}');
  fs.writeFileSync(path.join(cwd, "packages/core/package.json"), '{"name":"i18n-at","version":"0.3.1"}');
  fs.mkdirSync(path.join(cwd, "scripts"));
  for (const file of ["release.ts", "bump-version.ts"]) {
    fs.copyFileSync(path.join(import.meta.dirname, file), path.join(cwd, "scripts", file));
  }
  return cwd;
}

function registry(latest: string) {
  return {
    name: "i18n-at",
    "dist-tags": { latest },
    versions: { [latest]: { dist: { integrity: "sha512-same" } } },
  };
}

test("increments stable versions and compares numerically", () => {
  assert.equal(nextVersion("0.1.9", "patch"), "0.1.10");
  assert.equal(nextVersion("0.1.9", "minor"), "0.2.0");
  assert.equal(nextVersion("0.1.9", "major"), "1.0.0");
  assert(compare("0.1.10", "0.1.9") > 0);
  for (const version of ["01.0.0", "0.1.0-rc.0", "0.3.1\nx=y", "latest", "v1.0.0"]) {
    assert.throws(() => nextVersion(version, "patch"));
  }
  assert.throws(() => nextVersion("0.1.0", "other"));
});

test("registry failures cannot be interpreted as available versions", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("", { status: 503 }));
  await assert.rejects(metadata(), /503/);
});

test("retries require the same tarball and never move latest backwards", () => {
  assert.equal(publicationState(registry("0.3.0"), "0.3.1", "sha512-new"), "publish");
  const data = registry("0.3.1");
  assert.equal(publicationState(data, "0.3.1", "sha512-same"), "verified");
  assert.throws(() => publicationState(data, "0.3.1", "sha512-other"), /differs/);
  assert.throws(() => publicationState(data, "0.3.0", "sha512-old"), /Refusing/);
});

test("dry runs and unresolved releases leave working files untouched", (t) => {
  const cwd = fixture(t);
  const bump = (latest: string, ...args: string[]) => {
    fs.writeFileSync(path.join(cwd, "mock.cjs"),
      `globalThis.fetch = async () => Response.json(${JSON.stringify(registry(latest))})`);
    return execFileSync("jiti", ["scripts/bump-version.ts", "patch", ...args], {
      cwd, stdio: "pipe",
      env: { ...process.env, NODE_OPTIONS: "--require=./mock.cjs" },
    });
  };
  const file = path.join(cwd, "packages/core/package.json");
  const before = fs.readFileSync(file);
  bump("0.3.1", "--dry-run");
  assert.throws(() => bump("0.3.0"), /Resolve/);
  assert.deepEqual(fs.readFileSync(file), before);
  bump("0.3.1");
  assert.equal(manifests(cwd).core.version, "0.3.2");
});

test("recover the tagged source, reject wrong versions and unrelated tags", (t) => {
  const cwd = fixture(t);
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const source = (version: string) => sourceCommit(version, cwd);
  git("init", "-q");
  git("config", "user.email", "test@example.org");
  git("config", "user.name", "Test");
  git("config", "commit.gpgsign", "false");
  git("config", "tag.gpgSign", "false");
  git("add", ".");
  git("commit", "-qm", "version");
  const original = git("rev-parse", "HEAD");
  assert.equal(source("0.3.1"), original);
  assert.throws(() => source("0.3.2"), /must match/);
  git("tag", "-a", "v0.3.1", "-m", "release");
  git("commit", "-qm", "after release", "--allow-empty");
  assert.equal(source("0.3.1"), original);
  git("tag", "-f", "v0.3.1");
  git("checkout", "-q", "--detach", original);
  assert.throws(() => source("0.3.1"));
});

test("GitHub release retries preserve notes, repair placeholders and reject tag conflicts", (t) => {
  const cwd = fixture(t);
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("init", "-q");
  git("-c", "user.name=Test", "-c", "user.email=test@example.org", "commit",
    "--allow-empty", "--no-gpg-sign", "-qm", "version");
  const sha = git("rev-parse", "HEAD");
  fs.writeFileSync(path.join(cwd, "gh"), `#!/bin/sh
echo "$@" >> "$RUNNER_TEMP/commands"
case "$*" in
  "api --paginate "*) echo "$EXISTING" ;;
  "api repos/test/repo/releases/1 "*) echo "$BODY" ;;
  "api --method POST "*) echo "Generated notes" ;;
  "release view "*) echo "https://example.org/release" ;;
esac
`, { mode: 0o755 });
  const run = (existing: string, body: string, source = sha) => {
    const log = path.join(cwd, "commands");
    fs.writeFileSync(log, "");
    execFileSync("jiti", [path.join(import.meta.dirname, "github-release.ts")], {
      cwd,
      stdio: "pipe",
      env: {
        PATH: cwd + path.delimiter + process.env.PATH,
        VERSION: "0.3.1", SOURCE: source, EXISTING: existing, BODY: body,
        RUNNER_TEMP: cwd, GITHUB_REPOSITORY: "test/repo",
        GITHUB_STEP_SUMMARY: path.join(cwd, "summary"),
      },
    });
    return fs.readFileSync(log, "utf8");
  };
  assert.match(run("", ""), /release create v0.3.1 .*--generate-notes/);
  git("-c", "tag.gpgSign=false", "tag", "v0.3.1");
  assert.doesNotMatch(run("1", "Maintainer notes"), /release (edit|create)/);
  assert.match(run("1", "Automated release for v0.3.1."), /release edit v0.3.1/);
  assert.throws(() => run("1", "", "0".repeat(40)), /different commit/);
});

test("only correct the historical 0.3.1 repository casing for npm provenance", () => {
  const url = "git+https://github.com/Jabelic-Works/i18n-at.git";
  const original = { version: "0.3.1", repository: { url: url.toLowerCase() }, name: "i18n-at" };
  const canonical = { ...original, repository: { url } };
  assert.deepEqual(JSON.parse(releaseManifest(JSON.stringify(original))), canonical);
  assert.equal(releaseManifest(JSON.stringify(canonical)), JSON.stringify(canonical));
  assert.throws(() => releaseManifest(JSON.stringify({ ...original, version: "0.3.2" })), /provenance/);
  assert.throws(() => releaseManifest(JSON.stringify({ ...original, repository: { url: "other" } })), /provenance/);
});
