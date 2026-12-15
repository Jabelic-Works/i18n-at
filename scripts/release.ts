import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

interface Manifest {
  name: string;
  version: string;
  private?: boolean;
}

interface PackageManifest extends Manifest {
  repository: { url: string };
  exports: Record<string, Record<string, string>>;
}

export interface Registry {
  name: string;
  "dist-tags": { latest: string };
  versions: Record<string, { dist: { integrity: string } }>;
}

const registry = "https://registry.npmjs.org/i18n-at";
const repository = "git+https://github.com/Jabelic-Works/i18n-at.git";

// npm verifies the exact case in GitHub's provenance. Only the immutable
// v0.3.1 tag needs a correction in the temporary packaging worktree.
export function releaseManifest(original: string) {
  const pkg: PackageManifest = JSON.parse(original);
  if (pkg.version === "0.3.1" && pkg.repository.url === repository.toLowerCase()) {
    pkg.repository.url = repository;
    return JSON.stringify(pkg, null, 2) + "\n";
  }
  assert.equal(pkg.repository.url, repository, "Repository must match GitHub provenance");
  return original;
}

function parseVersion(version: string) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const parts = version.split(".").map(Number);
  assert(parts.every(Number.isSafeInteger), "Invalid release version");
  return parts;
}

export function compare(a: string, b: string) {
  const left = parseVersion(a);
  const right = parseVersion(b);
  return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

export function nextVersion(version: string, type: string) {
  const parts = parseVersion(version);
  const index = ["major", "minor", "patch"].indexOf(type);
  assert(index >= 0, "Expected patch, minor or major");
  parts[index]++;
  return parts.fill(0, index + 1).join(".");
}

export function manifests(directory: string) {
  const read = (file: string): Manifest => JSON.parse(fs.readFileSync(path.join(directory, file), "utf8"));
  const root = read("package.json");
  const core = read("packages/core/package.json");
  assert.equal(root.private, true);
  assert.equal(core.name, "i18n-at");
  assert.equal(root.version, core.version, "Root and core versions differ");
  parseVersion(core.version);
  return { root, core };
}

export async function metadata(): Promise<Registry> {
  const response = await fetch(registry, {
    headers: { "Cache-Control": "no-cache" },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`);
  const data = await response.json() as Registry;
  assert.equal(data.name, "i18n-at");
  const latest = data["dist-tags"].latest;
  parseVersion(latest);
  assert(data.versions[latest], "Missing npm latest version");
  return data;
}

export function publicationState(data: Registry, version: string, integrity: string) {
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
export function sourceCommit(version: string, cwd: string) {
  parseVersion(version);
  assert.equal(version, manifests(cwd).core.version, "Requested version must match main");
  const git = (...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const tag = `v${version}`;
  const ref = git("tag", "--list", tag) ? `refs/tags/${tag}` : "HEAD";
  const sha = git("rev-parse", `${ref}^{commit}`);
  git("merge-base", "--is-ancestor", sha, "HEAD");
  return sha;
}

export function inspectTarball(file: string, version: string) {
  const tar = (...args: string[]) => execFileSync("tar", args, { encoding: "utf8" }).trim();
  const pkg: PackageManifest = JSON.parse(tar("-xOzf", file, "package/package.json"));
  assert.equal(pkg.name, "i18n-at");
  assert.equal(pkg.version, version);
  assert.equal(pkg.repository.url, repository, "Packed repository must match GitHub provenance");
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
