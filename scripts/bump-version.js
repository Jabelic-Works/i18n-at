#!/usr/bin/env node
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { manifests, metadata, nextVersion } = require("./release");

async function main() {
  const [type, option, ...extra] = process.argv.slice(2);
  if (!type || ["--help", "-h"].includes(type)) {
    console.log("node scripts/bump-version.js <patch|minor|major> [--dry-run]");
    return;
  }
  assert(!extra.length && (!option || option === "--dry-run"), "Unexpected arguments");
  const directory = path.resolve(__dirname, "..");
  const { root, core } = manifests(directory);
  const version = nextVersion(core.version, type);
  const data = await metadata();
  if (data["dist-tags"].latest !== core.version) {
    const reason = `npm latest is ${data["dist-tags"].latest}. Resolve ${core.version} before preparing another version.`;
    if (option !== "--dry-run") throw new Error(reason);
    console.log(reason);
  }
  assert(!data.versions[version], "Version already published");
  console.log(`${core.version} → ${version}`);
  if (option === "--dry-run") return;
  for (const [file, pkg] of [["package.json", root], ["packages/core/package.json", core]]) {
    fs.writeFileSync(path.join(directory, file), JSON.stringify({ ...pkg, version }, null, 2) + "\n");
  }
  console.log("Submit both manifests in a release PR. The release workflow creates the tag after npm verification.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
