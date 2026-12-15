import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { sourceCommit } from "./release.ts";

const { VERSION, SOURCE, GITHUB_REPOSITORY, GITHUB_STEP_SUMMARY } = process.env;
assert(VERSION && SOURCE && GITHUB_REPOSITORY && GITHUB_STEP_SUMMARY, "Missing release context");
assert.equal(sourceCommit(VERSION, process.cwd()), SOURCE, "Release tag points to a different commit");

const tag = `v${VERSION}`;
const link = `[i18n-at@${VERSION} on npm](https://www.npmjs.com/package/i18n-at/v/${VERSION})`;
const gh = (...args: string[]) => execFileSync("gh", args, { encoding: "utf8" }).trim();
const releases = `repos/${GITHUB_REPOSITORY}/releases`;

// Only an empty successful result means the release is missing.
const existing = gh("api", "--paginate", releases + "?per_page=100",
  "--jq", `.[] | select(.tag_name == "${tag}") | .id`);
if (!existing) {
  gh("release", "create", tag, "--target", SOURCE, "--title", tag, "--notes", link, "--generate-notes");
} else if (tag === "v0.3.1") {
  const body = gh("api", `${releases}/${existing}`, "--jq", ".body");
  if (body === "Automated release for v0.3.1.") {
    const notes = gh("api", "--method", "POST", releases + "/generate-notes",
      "-f", `tag_name=${tag}`, "-f", "previous_tag_name=v0.3.0", "--jq", ".body");
    const summary = "Updates the usage guide and React examples. The core source is unchanged from v0.3.0.";
    gh("release", "edit", tag, "--notes", [link, summary, notes].join("\n\n"));
  }
}
const url = gh("release", "view", tag, "--json", "url", "--jq", ".url");
appendFileSync(GITHUB_STEP_SUMMARY, `[GitHub Release ${tag}](${url})\n`);
