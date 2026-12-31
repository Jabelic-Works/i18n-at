# Documentation

[Production](https://i18n-at-docs.jabelic.workers.dev/) is an assets-only Cloudflare Worker named `i18n-at-docs`. English lives at `/` and Japanese at `/ja-jp/`. Edit Markdown under `docs/` and update both sidebars in `docs/.vitepress/config.mts` when adding a guide.

## Local development

Run commands from the repository root. Use the Node version in `mise.toml` (26.13.1) and pnpm 10.12.4. The root lockfile covers the entire workspace. The install provides VitePress and the [Cloudflare CLI](https://developers.cloudflare.com/cf/). Run `pnpm docs:browser` once and after Playwright updates to install the matching [Chromium headless shell](https://playwright.dev/docs/browsers#chromium-headless-shell). The checks use an isolated browser profile.

```sh
pnpm install --frozen-lockfile
pnpm docs:browser
pnpm docs:dev
```

Stop the dev server before running the production build and preview.

```sh
pnpm docs:build
pnpm docs:check
pnpm docs:preview
```

The local preview serves `docs/.vitepress/dist` on port 4173. The check starts its own preview, checks links and fragments, exercises search in both languages and tests direct loads, reloads, assets, GitHub links and 404s. It also runs `cf deploy ./docs/.vitepress/dist --dry-run` and compares the assets in the resulting Cloudflare Build Output with the tested site. No login is needed.

The [static directory deployment](https://developers.cloudflare.com/cf/projects/#deploy-a-static-assets-directory) reads `cloudflare.config.ts`. VitePress copies `docs/public/_headers` into the site. Only fingerprinted assets under `/assets/` are immutable. HTML and `hashmap.json` must revalidate. Extensionless pages and directory indexes use Cloudflare's automatic HTML handling. Missing paths serve `404.html` with status 404. The four original English guides still have their own URLs.

## Production and previews

[Main CI](https://github.com/Jabelic-Works/i18n-at/actions/workflows/main-ci.yml) checks pull requests without Cloudflare credentials. Pushes to `main` publish changes to docs, Cloudflare configuration, the docs or main workflow, the root manifest, pnpm configuration or lockfile, and the Node version. Use **Run workflow** on **main** to run all checks and redeploy manually.

After the applicable CI jobs succeed, the production job downloads the same run's validated Build Output, verifies its digest, checks for newer docs changes on main and runs `pnpm exec cf deploy --prebuilt`. It then compares the live pages with that build and runs browser smoke tests. Check the job summary for the URL. A failed smoke test can mean the new version is already live.

### GitHub environment

In the repository's **Settings → Environments**, restrict `docs-production` to the `main` branch.

Create an [account API token](https://developers.cloudflare.com/fundamentals/api/get-started/account-owned-tokens/) for the existing Worker.

1. Open **Account API tokens → Create token → Start from scratch** in the target Cloudflare account.
2. Choose **Specified Workers** and select only `i18n-at-docs`. Grant **Individual Workers → Editor**.
3. Review the policy and remove any other permissions, including any template defaults under **Other selected permissions**. The [Editor role](https://developers.cloudflare.com/workers/authorization/workers/) can deploy this Worker. The workflow does not manage Pages, custom domains or zone routes.

Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in `docs-production` using the GitHub UI or the prompts below. When rotating the token, update only `CLOUDFLARE_API_TOKEN`. Keep credentials out of command arguments, source files and chat.

```sh
gh secret set CLOUDFLARE_ACCOUNT_ID --env docs-production
gh secret set CLOUDFLARE_API_TOKEN --env docs-production
gh secret list --env docs-production
```

### CLI access

For a local operator session, run `pnpm exec cf auth whoami`. If needed, run `pnpm exec cf auth login` and approve the browser prompt. Verify the account before uploading. The CLI has its own login, independent of Wrangler.

For a shareable [Worker Preview](https://developers.cloudflare.com/cf/projects/#deploy-a-preview), choose a preview name and run the smoke test with the returned preview URL. This does not switch production traffic. Treat preview URLs as public.

```sh
pnpm docs:build
pnpm docs:check
pnpm exec cf previews deploy ./docs/.vitepress/dist --preview-name docs-review
pnpm docs:smoke https://docs-review-i18n-at-docs.jabelic.workers.dev/
```

Prefer the manual GitHub workflow for production. If Actions is unavailable, use a clean, up-to-date checkout of `main` after CI passes. Avoid overlapping an Actions deployment. Run `pnpm install --frozen-lockfile` and `pnpm docs:deploy` to build, check, deploy the prebuilt output and smoke-test it. To repeat just the live check, run `pnpm docs:smoke` with the exact deployed Build Output in `.cloudflare/output/v1/`.

## Rollback

Find the last healthy Worker version in the deployment history. Use its version UUID, distinct from the deployment ID. Replace `VERSION_UUID` below and confirm the deployment. Check both home pages, a guide, search and a missing path. Revert the faulty change on main so the next deployment preserves the fix.

```sh
pnpm exec cf workers deployments list --worker i18n-at-docs
pnpm exec cf workers deployments create --worker i18n-at-docs --strategy percentage \
  --versions '[{"version_id":"VERSION_UUID","percentage":100}]'
```

## Legacy Pages address

Keep the `i18n-at-docs` Pages project for [old bookmarks](https://i18n-at-docs.pages.dev/). Its only file is `cloudflare/pages-redirect/_redirects`. The rule sends a permanent redirect to the same path and query on Workers. Keep it outside the Workers assets to avoid a redirect loop. Routine deployments leave Pages untouched.

Only when changing the redirect, use a separate login with Pages edit access. Record the current production deployment ID, deploy to a preview branch, inspect its `Location` headers and verify Workers before repeating with `--branch main`.

```sh
pnpm exec cf pages get i18n-at-docs | jq -r '.canonical_deployment.id'
pnpm exec cf pages deployments create i18n-at-docs --branch migration-check \
  --manifest '{}' --redirects cloudflare/pages-redirect/_redirects
curl -I 'https://PREVIEW_HOST/ja-jp/api/core-functions?source=docs'
```

To restore the prior Pages deployment, run `pnpm exec cf pages deployments rollback DEPLOYMENT_ID --project-name i18n-at-docs`. Clients may cache a permanent redirect. Keep Workers serving a healthy version during recovery.

# Pull request checks

In the [main ruleset](https://github.com/Jabelic-Works/i18n-at/rules/7569557), enable **Require status checks to pass before merging**, select `integration-test` from GitHub Actions, and enable **Require branches to be up to date before merging**. This is a repository setting and must be enabled separately from the workflow.

[Main CI](https://github.com/Jabelic-Works/i18n-at/actions/workflows/main-ci.yml) runs `integration-test` on every PR. It requires successful change detection and all applicable jobs to pass. When another PR lands, update the branch and wait for a fresh result. Two dependency updates can each pass in isolation and still introduce duplicate keys when their lockfile changes are combined.

## Secret scanning

Betterleaks scans the commit range on pushes and pull requests. A new branch or a rebase can leave the previous commit unavailable, in which case the scan covers the full history reachable from `HEAD`. To reproduce that scan locally, run Betterleaks 2.0.3 from the root of a full clone.

```sh
betterleaks git --config .betterleaks.toml --revision=HEAD --include=merges --redact --silent
```

The configuration keeps the default rules and filters six translated form labels only in three reviewed versions of the example files. A change to any of those files gives it a new Git blob ID and the filter no longer matches.

# Releasing i18n-at

Only `packages/core` is published. [npm](https://www.npmjs.com/package/i18n-at) records the public version. A green Main CI run alone does not confirm publication.

## One-time setup

1. Restrict the GitHub environment `npm-production` to the **main branch**. Set `jabelic` as the only required reviewer and disable administrator bypass. Leave **Prevent self-review** unchecked so `jabelic` can approve a manually triggered release. Keep this environment separate from Cloudflare credentials.
2. A maintainer with npm two-factor authentication must [configure Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) for the package `i18n-at`. Use GitHub Actions, owner `Jabelic-Works`, repository `i18n-at`, workflow filename `release.yml`, environment `npm-production`, and allow direct `npm publish`. The workflow does not need permission to manage dist-tags separately.
3. Complete the first publish within two days of registration. After confirming OIDC works, remove any unused publishing tokens and consider disabling token-based publishing in npm settings.

With npm 11.15 or later, the equivalent setup commands for a signed-in maintainer are

```sh
npm trust list i18n-at
npm trust github i18n-at --repo Jabelic-Works/i18n-at --file release.yml --env npm-production --allow-publish
```

Skip creation if the correct connection already exists. The publishing job runs on a GitHub-hosted runner with OIDC and provenance. No npm secret is required.

## Local release checks

Run `pnpm install --frozen-lockfile` at the repository root. The release scripts use TypeScript and the workspace's pinned `jiti`. Run `pnpm release:check` to type-check them and run their tests. To build and inspect the tarball without publishing, use

```sh
pnpm exec jiti scripts/pack-release.ts "$(mktemp -d)"
```

The pack script builds the tag for an existing release or the current commit for a new release in a temporary Git worktree. It ignores uncommitted package changes and runs npm's dry run for an unpublished version.

## Normal release

Run [Prepare release PR](https://github.com/Jabelic-Works/i18n-at/actions/workflows/prepare-release.yml) on `main`. Choose patch, minor or major. Preview first, then clear **Preview only** to submit the two version changes for review. If Actions cannot create the PR, use the branch link in the summary. Locally, `pnpm version:dry-run` previews a patch without changing files. Use `pnpm version:patch`, `pnpm version:minor` or `pnpm version:major` on a branch to prepare a PR yourself.

Merging a version increase triggers [Main CI](https://github.com/Jabelic-Works/i18n-at/actions/workflows/main-ci.yml). After CI passes, it requests a separate [Release](https://github.com/Jabelic-Works/i18n-at/actions/workflows/release.yml) run. Dependency updates with an unchanged core version skip this step.

The workflow type-checks, tests, builds and packs the package once. Only `jabelic` can approve publication. In the **Release** run, check the version and source commit in the summary, then choose **Review deployments**, select **npm-production** and click **Approve and deploy**. This approval also applies to recovery runs. Dry runs skip publication and approval.

After approval, the workflow publishes the validated tarball and waits up to five minutes for the registry version, SHA-512 integrity and `latest` to match. It then creates the tag and GitHub Release with an npm link and GitHub-generated release notes. Check the **Release** summary for both links.

## Preview and recovery

Run **Release** on `main` with the exact current version from both manifests, without a leading `v`. The default dry run builds and checks the package without publishing. To publish or resume an interrupted release, repeat with `dry_run=false` after checking the source commit in the summary.

```sh
version=$(node -p 'require("./packages/core/package.json").version')
gh workflow run release.yml --ref main -f version="$version" -f dry_run=true
npm view i18n-at dist-tags
```

If a tag already exists, the workflow builds its commit and lockfile after confirming it belongs to the history of main. New npm uploads must come from the workflow commit and use the exact GitHub owner and repository casing in the checked-in package manifest. If npm already has the same tarball, the workflow skips upload and can create a missing GitHub Release. Existing tags and release notes stay unchanged. A different tarball, a newer `latest`, or a conflicting tag stops the run. Investigate any mismatch before preparing another release. Published npm versions are immutable. Ship a new patch for corrections.
