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
