import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { compare, nextVersion, metadata, publicationState, manifests, inspectTarball, sourceCommit } from "./release.ts";

function fixture(t: TestContext) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "release-test-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, "packages/core"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "package.json"), '{"private":true,"version":"1.2.3"}');
  fs.writeFileSync(path.join(cwd, "packages/core/package.json"), '{"name":"i18n-at","version":"1.2.3"}');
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
  for (const version of ["01.0.0", "0.1.0-rc.0", "1.2.3\nx=y", "latest", "v1.0.0"]) {
    assert.throws(() => nextVersion(version, "patch"));
  }
  assert.throws(() => nextVersion("0.1.0", "other"));
});

test("registry failures cannot be interpreted as available versions", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("", { status: 503 }));
  await assert.rejects(metadata(), /503/);
});

test("retries require the same tarball and never move latest backwards", () => {
  assert.equal(publicationState(registry("1.2.2"), "1.2.3", "sha512-new"), "publish");
  const data = registry("1.2.3");
  assert.equal(publicationState(data, "1.2.3", "sha512-same"), "verified");
  assert.throws(() => publicationState(data, "1.2.3", "sha512-other"), /differs/);
  assert.throws(() => publicationState(data, "1.2.2", "sha512-old"), /Refusing/);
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
  bump("1.2.3", "--dry-run");
  assert.throws(() => bump("1.2.2"), /Resolve/);
  assert.deepEqual(fs.readFileSync(file), before);
  bump("1.2.3");
  assert.equal(manifests(cwd).core.version, "1.2.4");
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
  assert.equal(source("1.2.3"), original);
  assert.throws(() => source("1.2.4"), /must match/);
  git("tag", "-a", "v1.2.3", "-m", "release");
  git("commit", "-qm", "after release", "--allow-empty");
  assert.equal(source("1.2.3"), original);
  git("tag", "-f", "v1.2.3");
  git("checkout", "-q", "--detach", original);
  assert.throws(() => source("1.2.3"));
});

test("GitHub release retries preserve existing releases and reject tag conflicts", (t) => {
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
  "release view "*) echo "https://example.org/release" ;;
esac
`, { mode: 0o755 });
  const run = (existing: string, source = sha) => {
    const log = path.join(cwd, "commands");
    fs.writeFileSync(log, "");
    execFileSync("jiti", [path.join(import.meta.dirname, "github-release.ts")], {
      cwd,
      stdio: "pipe",
      env: {
        PATH: cwd + path.delimiter + process.env.PATH,
        VERSION: "1.2.3", SOURCE: source, EXISTING: existing,
        RUNNER_TEMP: cwd, GITHUB_REPOSITORY: "test/repo",
        GITHUB_STEP_SUMMARY: path.join(cwd, "summary"),
      },
    });
    return fs.readFileSync(log, "utf8");
  };
  assert.match(run(""), /release create v1.2.3 .*--generate-notes/);
  git("-c", "tag.gpgSign=false", "tag", "v1.2.3");
  assert.doesNotMatch(run("1"), /release (edit|create)/);
  assert.throws(() => run("1", "0".repeat(40)), /different commit/);
});

test("reject a packed repository with the wrong owner casing", (t) => {
  const cwd = fixture(t);
  const file = path.join(cwd, "package.tgz");
  const packageDir = path.join(cwd, "package");
  fs.mkdirSync(packageDir);
  const pkg = {
    name: "i18n-at",
    version: "1.2.3",
    repository: { url: "git+https://github.com/jabelic-works/i18n-at.git" },
  };
  fs.writeFileSync(path.join(packageDir, "package.json"), JSON.stringify(pkg));
  execFileSync("tar", ["-czf", file, "package/package.json"], { cwd });
  assert.throws(() => inspectTarball(file, pkg.version), /provenance/);
});
