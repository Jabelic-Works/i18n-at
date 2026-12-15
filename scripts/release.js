const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const registry = "https://registry.npmjs.org/i18n-at";

function parseVersion(version) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const parts = version.split(".").map(Number);
  assert(parts.every(Number.isSafeInteger), "Invalid release version");
  return parts;
}

function compare(a, b) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function nextVersion(version, type) {
  const parts = parseVersion(version);
  const index = ["major", "minor", "patch"].indexOf(type);
  assert(index >= 0, "Expected patch, minor or major");
  parts[index]++;
  return parts.fill(0, index + 1).join(".");
}

function manifests(directory) {
  const read = (file) => JSON.parse(fs.readFileSync(path.join(directory, file), "utf8"));
  const root = read("package.json");
  const core = read("packages/core/package.json");
  assert.equal(root.private, true);
  assert.equal(core.name, "i18n-at");
  assert.equal(root.version, core.version, "Root and core versions differ");
  parseVersion(core.version);
  return { root, core };
}

async function metadata() {
  const response = await fetch(registry, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`);
  const data = await response.json();
  assert.equal(data.name, "i18n-at");
  const latest = data["dist-tags"].latest;
  parseVersion(latest);
  assert(data.versions[latest], "Missing npm latest version");
  return data;
}

function publicationState(data, version, integrity) {
  const latest = data["dist-tags"].latest;
  assert(compare(version, latest) >= 0, `Refusing to replace npm latest ${latest} with ${version}`);
  const published = data.versions[version];
  if (!published) return "publish";
  assert.equal(published.dist.integrity, integrity, "Published tarball differs from this build");
  assert.equal(latest, version, "Published version is not npm latest");
  return "verified";
}

// A failed historical release can already have a tag. Rebuild its exact source
// and lockfile instead of attaching different bytes to the same release.
function sourceCommit(version) {
  parseVersion(version);
  const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
  const tag = `v${version}`;
  const ref = git("tag", "--list", tag) ? `refs/tags/${tag}` : "HEAD";
  const sha = git("rev-parse", `${ref}^{commit}`);
  git("merge-base", "--is-ancestor", sha, "HEAD");
  return sha;
}

function inspectTarball(file, version) {
  const tar = (...args) => execFileSync("tar", args, { encoding: "utf8" }).trim();
  const pkg = JSON.parse(tar("-xOzf", file, "package/package.json"));
  assert.equal(pkg.name, "i18n-at");
  assert.equal(pkg.version, version);
  assert.match(pkg.repository.url, /^git\+https:\/\/github\.com\/jabelic-works\/i18n-at\.git$/i);
  const files = new Set(tar("-tzf", file).split("\n"));
  for (const file of files) {
    assert.match(file, /^package\/(README\.md|package\.json|dist\/[\w.-]+\.(c?js|d\.c?ts))$/);
  }
  for (const key of [".", "./client", "./server"]) {
    for (const kind of ["import", "require", "types"]) {
      const entry = pkg.exports[key][kind];
      assert(files.has(`package/${entry.slice(2)}`), `Missing ${entry}`);
    }
  }
  for (const ext of ["js", "cjs"]) {
    assert.match(tar("-xOzf", file, `package/dist/client.${ext}`), /^["']use client["']/);
  }
  return "sha512-" + createHash("sha512").update(fs.readFileSync(file)).digest("base64");
}

async function main() {
  const [command, version, file] = process.argv.slice(2);
  const { core } = manifests(".");
  assert.equal(version, core.version, "Requested version must match main");
  if (command === "source") {
    console.log(sourceCommit(version));
    return;
  }
  assert.equal(command, "inspect");
  const integrity = inspectTarball(file, version);
  const state = publicationState(await metadata(), version, integrity);
  console.log(`integrity=${integrity}\nstate=${state}`);
}

if (require.main === module) main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

module.exports = { compare, nextVersion, manifests, metadata, publicationState, sourceCommit, inspectTarball };
