# Nuxt example

This Nuxt 4 app uses the local `i18n-at/vue` adapter. Enter your name and switch
languages. The greeting updates as you type, and the URL keeps the selected
language across reloads.

## Run locally

From the repository root, build the workspace package before starting Nuxt.

```sh
pnpm install --frozen-lockfile
pnpm --filter i18n-at build
pnpm --filter nuxt-app dev
```

Open `/en-US`, `/ja-JP`, or `/zh-CN` on the server printed by Nuxt. The root
redirects to English. Unsupported locales return a 404.

## How it works

- [app/i18n.ts](app/i18n.ts) defines the messages and exports a typed `useI18n`.
- [app/plugins/i18n.ts](app/plugins/i18n.ts) installs the plugin on each Vue app.
  Each server request gets its own locale.
- [The locale page](app/pages/%5Blocale%5D.vue) validates the route parameter,
  sets the locale before rendering, and uses Nuxt's `useState` to keep the name
  across client-side navigation.

## Verify

```sh
pnpm --filter nuxt-app typecheck
pnpm --filter nuxt-app build
pnpm --filter nuxt-app check:ssr
```

The type check runs Vize with Nuxt's generated app configuration. Remove the
second argument from `t(m.welcome, ...)` to see the required parameter error.
The SSR test starts the production server on a temporary local port and checks
the redirect, concurrent requests for all three languages, and the 404 response.
