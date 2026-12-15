const assert = require("node:assert/strict");
const { test } = require("node:test");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { compare, nextVersion, metadata, publicationState, manifests } = require("./release");

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "release-test-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.mkdirSync(path.join(cwd, "packages/core"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "package.json"), '{"private":true,"version":"0.3.1"}');
  fs.writeFileSync(path.join(cwd, "packages/core/package.json"), '{"name":"i18n-at","version":"0.3.1"}');
  for (const file of ["release.js", "bump-version.js"]) {
    fs.mkdirSync(path.join(cwd, "scripts"), { recursive: true });
    fs.copyFileSync(path.join(__dirname, file), path.join(cwd, "scripts", file));
  }
  return cwd;
}

function registry(latest) {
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
  const bump = (latest, ...args) => {
    fs.writeFileSync(path.join(cwd, "mock.cjs"),
      `globalThis.fetch = async () => Response.json(${JSON.stringify(registry(latest))})`);
    return execFileSync(process.execPath, ["-r", "./mock.cjs", "scripts/bump-version.js", "patch", ...args],
      { cwd, stdio: "pipe" });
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
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const source = (version) => execFileSync(process.execPath, ["scripts/release.js", "source", version],
    { cwd, encoding: "utf8", stdio: "pipe" }).trim();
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
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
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
  const run = (existing, body, source = sha) => {
    const log = path.join(cwd, "commands");
    fs.writeFileSync(log, "");
    execFileSync("bash", [path.join(__dirname, "github-release.sh")], {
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
