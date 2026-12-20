# Vite + Solid 2 example

Switch between English, Japanese and Chinese to see a postcard from Tokyo Bay.
The example uses the workspace build of `i18n-at/solid`.

## Run locally

From the repository root, run these commands and open the URL printed by Vite.

```sh
pnpm install --frozen-lockfile
pnpm --filter i18n-at build
pnpm --filter vite-solid-example dev
```

## How it works

[The message catalog](src/i18n.ts) defines the greeting and status messages
up front. [The app](src/main.tsx) fetches a place name from a local text file
for each locale. A 700 ms delay makes the pending state visible on localhost.

```tsx
const { locale, t, m } = useI18n();
const place = createMemo(() => loadPlace(locale()));

return (
  <Loading fallback={<p>{t(m().loading)}</p>}>
    <h1>{t(m().greeting, { place: place() })}</h1>
    <p>{isPending(place) ? t(m().updating) : t(m().hint)}</p>
  </Loading>
);
```

Solid tracks the locale read in `createMemo`. On the first request, `<Loading>`
shows the fallback. On later changes, the previous greeting stays visible
until the new place and translation can appear together. `<Errored>` offers a
localized retry button if a request fails.

## Verify the production build

After building the core package, run the following commands from the repository root.

```sh
pnpm --filter vite-solid-example build
pnpm --filter vite-solid-example exec playwright-core install --only-shell --no-remove chromium
pnpm --filter vite-solid-example check:async
```

The [Chromium test](test/async.mjs) holds responses to check the initial fallback,
the pending greeting and the document language. It also simulates a failed
request and retries it.
