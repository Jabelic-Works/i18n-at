import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { manifests, metadata, nextVersion } from "./release.ts";

const [type, option, ...extra] = process.argv.slice(2);
if (!type || ["--help", "-h"].includes(type)) {
  console.log("pnpm exec jiti scripts/bump-version.ts <patch|minor|major> [--dry-run]");
  process.exit(0);
}
assert(!extra.length && (!option || option === "--dry-run"), "Unexpected arguments");

const directory = path.resolve(import.meta.dirname, "..");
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
if (option !== "--dry-run") {
  for (const [file, pkg] of [["package.json", root], ["packages/core/package.json", core]] as const) {
    fs.writeFileSync(path.join(directory, file), JSON.stringify({ ...pkg, version }, null, 2) + "\n");
  }
  console.log("Submit both manifests in a release PR. The workflow creates the tag after npm verification.");
}
