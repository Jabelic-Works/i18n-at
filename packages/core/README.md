# i18n-at

🌍 **Framework-agnostic internationalization with typed messages and optional framework adapters**

[View i18n-at on npm](https://www.npmjs.com/package/i18n-at)

## ✨ Features

- 🏗️ **Co-location First** - Define messages right where they're used
- 🛡️ **Typed messages** - Infer locale keys and required parameters from message literals
- 🔍 **IDE Code Jumping** - Jump directly to message definitions

## 🚀 Quick Start

### Installation

```bash
npm install i18n-at
```

### JavaScript and TypeScript

Use the same messages in a browser, a server or a CLI. Pass the locale for each request or render. The core has no runtime dependencies.

```ts
// messages.ts
import { defineMessages, getI18n } from "i18n-at";

export const { messages } = defineMessages({
  en: { welcome: "Welcome, {name}!" },
  ja: { welcome: "{name}さん、ようこそ！" },
});

const { t, m } = getI18n(messages, "ja");
t(m.welcome, { name: "Ada" }); // "Adaさん、ようこそ！"
```

TypeScript suggests and requires `name` for this message. Both `t(m.welcome)` and `t("welcome", {})` are errors. JavaScript callers also get a `Missing interpolation parameter: name` error at runtime. Messages without placeholders still take a single argument.

Call `getI18n` again when the locale changes. `i18n-at/server` exports the same functions.

### ICU MessageFormat 1

Import the optional `mf1` formatter for [ICU MessageFormat 1 (MF1)](https://i18n-at-docs.jabelic.workers.dev/essentials/message-format-syntax#icu-messageformat-1). The `i18n-at/mf1` entry point is available from 0.6.0.

```ts
import { getI18n } from "i18n-at";
import { mf1 } from "i18n-at/mf1";

const { t, m } = getI18n({ en: { files: "{n, plural, one {# file} other {# files}}" } }, "en", mf1);
t(m.files, { n: 2 }); // "2 files"

const place = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}";
t(place, { rank: 2 }); // "2nd"
t(place, { rank: 12 }); // "12th"
t("{rate, number, percent}", { rate: 0.25 }); // "25%"
t("{rate, number, ::percent}", { rate: 0.25 }); // "0.25%"
t("{price, number, ::currency/USD}", { price: 1234 }); // "$1,234.00"
t("{at, date, long}", { at: 1798644600000 }); // "December 30, 2026"
```

Dates and times take Unix timestamps in milliseconds. The default zone is UTC. Import `createMf1` from `i18n-at/mf1` to pass `createMf1({ timeZone: "Asia/Tokyo" })` to both the server and client.

### MessageFormat 2

For [Unicode MessageFormat 2](https://messageformat.unicode.org/docs/quick-start/), import `i18n-at/mf2` (available from 0.7.0) and install `messageformat@^4.1.0`. Other formats work without this peer.

```ts
import { getI18n } from "i18n-at";
import { mf2 } from "i18n-at/mf2";

const { t } = getI18n({ en: { rate: "{$n :percent}" } }, "en", mf2);
t("rate", { n: 0.25 }); // "25%"
```

See the [MF2 guide](https://i18n-at-docs.jabelic.workers.dev/essentials/message-format-syntax#messageformat-2) for plural selection, typed inputs and bidirectional text.

### Vue (optional)

The `i18n-at/vue` plugin requires Vue 3.5 or later. On earlier versions, use `getI18n` from `i18n-at` directly.

Install the plugin once per app. Export the composable from your own module so it keeps the message and locale types.

```ts
// i18n.ts
import { createI18n } from "i18n-at/vue";
import { messages } from "./messages";

export const i18n = createI18n({ messages, locale: "en" });
export const { useI18n } = i18n;
```

Call `app.use(i18n)` before mounting. Vue unwraps `m` and `locale` in templates. In scripts, read `m.value` and write `locale.value`.

```vue
<script setup lang="ts">
import { useI18n } from "./i18n";
const { t, m, locale } = useI18n();
</script>

<template>
  <p>{{ t(m.welcome, { name: "Ada" }) }}</p>
  <button @click="locale = 'ja'">日本語</button>
</template>
```

### React (optional)

The provider and hooks in `i18n-at/client` require React 18 or later.

```tsx
// Define messages right where you use them
import { defineMessages } from "i18n-at";
import { I18nClientProvider, useI18n } from "i18n-at/client";

const { messages } = defineMessages({
  en: {
    dashboard: {
      title: "Dashboard",
      welcome: "Welcome, {name}!",
    },
  },
  ja: {
    dashboard: {
      title: "ダッシュボード",
      welcome: "{name} さん、ようこそ！",
    },
  },
});

function Dashboard() {
  const { t, m } = useI18n(messages); // Type-safe & IDE jumping!

  return (
    <div>
      <h1>{t(m.dashboard.title)}</h1>
      <p>{t(m.dashboard.welcome, { name: "User" })}</p>
    </div>
  );
}

function App() {
  return (
    <I18nClientProvider locale="en">
      <Dashboard />
    </I18nClientProvider>
  );
}
```

### Solid (optional)

The `i18n-at/solid` adapter supports Solid 1.9 and 2. On earlier versions, use `getI18n` from `i18n-at` directly.

Create a provider and a typed hook from the same messages. Read `m()` inside JSX to track locale changes. Each provider owns its own locale.

```tsx
import { createI18n } from "i18n-at/solid";
import { messages } from "./messages";

const { I18nProvider, useI18n } = createI18n({ messages, locale: "en" });

function Greeting() {
  const { t, m, setLocale } = useI18n();
  return <button onClick={() => setLocale("ja")}>{t(m().welcome, { name: "Ada" })}</button>;
}

export function App() {
  return (
    <I18nProvider>
      <Greeting />
    </I18nProvider>
  );
}
```

## Examples

- [Vite + React](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-react/README.md): client-rendered React with a language switcher
- [Vite + Solid 2](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-solid/README.md) keeps the current greeting visible while it loads a place name for the next locale.
- [Next.js App Router](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nextjs-app/README.md): server and client components
- [Nuxt](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nuxt-app/README.md) shows server-rendered greetings and client-side language switching with `i18n-at/vue`.

## 📖 Documentation

Read the guides in [English](https://i18n-at-docs.jabelic.workers.dev/) or [日本語](https://i18n-at-docs.jabelic.workers.dev/ja-jp/).

- [🚀 Quick Start Guide](https://i18n-at-docs.jabelic.workers.dev/essentials/getting-started) - Get started in minutes
- [📚 API Reference](https://i18n-at-docs.jabelic.workers.dev/api-reference) - Complete API documentation
- [🎯 Why i18n-at?](https://i18n-at-docs.jabelic.workers.dev/introduction/what-is-i18n-at) - Understanding the benefits
- [🏗️ Why Co-location Scales](https://i18n-at-docs.jabelic.workers.dev/introduction/why-co-location-scales) - Tradeoffs and why this model works in larger codebases
- [🔧 Advanced Usage](https://i18n-at-docs.jabelic.workers.dev/advanced-usage) - Advanced patterns and techniques

To edit the site, run `pnpm install --frozen-lockfile` and `pnpm docs:dev` from the repository root.
See the [documentation deployment guide](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md) for previews, Cloudflare setup and rollback.

## 🎯 Why This Library?

Unlike traditional i18n solutions that force you to manage translations in separate files, i18n-at lets you **define and use messages in the same place**:

### ✅ Our Co-location Benefits

- 🎯 **Easy Maintenance**: Messages live next to their usage
- 🔍 **IDE Code Jumping**: F12 jumps directly to message definitions
- 🛡️ **100% Type-safe**: Full TypeScript support
- 🧹 **Dead Code Detection**: Unused messages are easily spotted
- ⚡ **Faster Refactoring**: Change component? Messages move with it

## 🤝 Contributing

See the [Contributing Guide](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md) for documentation and [npm release instructions](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md#releasing-i18n-at).

## 📄 License

MIT © Jabelic

---

**Made with ❤️ for type-safe internationalization**
