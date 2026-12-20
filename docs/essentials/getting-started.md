# Getting Started

Start with plain JavaScript or TypeScript. No framework or provider is required.

## Basic Setup

### 1. Create Your First Messages

Define messages for your application:

```typescript
// messages.ts
import { defineMessages } from "i18n-at";

export const { messages } = defineMessages({
  en: {
    home: {
      title: "Welcome to i18n-at",
      description: "The type-safe internationalization library",
    },
  },
  ja: {
    home: {
      title: "i18n-atへようこそ",
      description: "タイプセーフな国際化ライブラリ",
    },
  },
});
```

### 2. Translate a message

```ts
import { getI18n } from "i18n-at";
import { messages } from "./messages";

const { t, m } = getI18n(messages, "ja");
t(m.home.title); // "i18n-atへようこそ"
```

Call `getI18n` again to switch locales. Each call is independent, so requests can use different languages at the same time.

## Switch locales in Vue (optional)

Install the `i18n-at/vue` plugin in a Vue 3.5 app. The returned `useI18n` keeps your message and locale types. Each app gets its own locale, including during server rendering.

```ts
// i18n.ts
import { createI18n } from "i18n-at/vue";
import { messages } from "./messages";

export const i18n = createI18n({ messages, locale: "en" });
export const { useI18n } = i18n;
```

```ts
// main.ts
import { createApp } from "vue";
import App from "./App.vue";
import { i18n } from "./i18n";

createApp(App).use(i18n).mount("#app");
```

```vue
<!-- App.vue -->
<script setup lang="ts">
import { useI18n } from "./i18n";

const { t, m, locale } = useI18n();
</script>

<template>
  <h1>{{ t(m.home.title) }}</h1>
  <button @click="locale = locale === 'en' ? 'ja' : 'en'">{{ locale }}</button>
</template>
```

Vue unwraps `m` and `locale` in templates. In scripts, use `t(m.value.home.title)` and assign to `locale.value`. Set `interpolationFormat` in `createI18n` to change the placeholder syntax.

### Use the plugin in Nuxt

The [Nuxt example](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nuxt-app/README.md) installs the plugin in `app/plugins/i18n.ts`. The page sets the locale from the URL before rendering, so the first HTML response already contains the translated greeting.

### Switch locales without the plugin

In Vue, use a computed property to update the translated title when the locale changes.

```ts
import { computed, ref } from "vue";
import { getI18n } from "i18n-at";
import { messages } from "./messages";

const locale = ref<keyof typeof messages>("en");
const title = computed(() => {
  const { t, m } = getI18n(messages, locale.value);
  return t(m.home.title);
});

title.value; // "Welcome to i18n-at"
locale.value = "ja";
title.value; // "i18n-atへようこそ"
```

## React and Next.js (optional)

### Use in Server Components

```typescript
// app/[locale]/page.tsx
import { getI18n } from "i18n-at";
import { messages } from "@/messages";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") return null;
  const { t, m } = getI18n(messages, locale);

  return (
    <main>
      <h1>{t(m.home.title)}</h1>
      <p>{t(m.home.description)}</p>
    </main>
  );
}
```

### Set up Provider for Client Components

If you plan to use Client Components with `useI18n` or `useLocale` hooks, you need to set up the locale provider:

```typescript
// app/[locale]/layout.tsx
import { I18nClientProvider } from "i18n-at/client";

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") return null;
  return (
    <html lang={locale}>
      <body>
        <I18nClientProvider locale={locale}>{children}</I18nClientProvider>
      </body>
    </html>
  );
}
```

### Use in Client Components

For Client Components, make sure you have the `I18nClientProvider` set up as shown above:

```typescript
// components/Header.tsx
"use client";
import { useI18n } from "i18n-at/client";
import { messages } from "@/messages";

export default function Header() {
  const { t, m } = useI18n(messages);

  return (
    <header>
      <h1>{t(m.home.title)}</h1>
    </header>
  );
}
```

**Important**: The `useI18n` and `useLocale` hooks require the `I18nClientProvider` to access the current locale. Without the provider, these hooks will not work.

## Switch locales in Solid (optional)

For Solid 1.9 or 2, use `i18n-at/solid` to create a provider and a hook typed to your messages. Call `m()` and `locale()` inside JSX to track locale changes.

```tsx
import { createI18n } from "i18n-at/solid";
import { messages } from "./messages";

const { I18nProvider, useI18n } = createI18n({ messages, locale: "en" });

function Header() {
  const { t, m, locale, setLocale } = useI18n();
  return (
    <header>
      <h1>{t(m().home.title)}</h1>
      <button onClick={() => setLocale(locale() === "en" ? "ja" : "en")}>
        {locale()}
      </button>
    </header>
  );
}

export function App() {
  return (
    <I18nProvider>
      <Header />
    </I18nProvider>
  );
}
```

Each provider owns its locale. Set `<I18nProvider initialLocale="ja">` to pick a starting language per request during SSR. Set `interpolationFormat` in `createI18n` to change the placeholder syntax.

The [Solid 2 example](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-solid/README.md) uses an async `createMemo` to fetch a place name for the selected locale. `<Loading>` shows a translated fallback on the first request. Later, `isPending` lets the app show a progress message while the current greeting stays visible.

## Key Features

### Type Safety

The `m` object is fully typed, enabling autocomplete and code navigation:

```typescript
const { t, m } = useI18n(messages);

// ✅ TypeScript knows these exist
t(m.home.title);
t(m.home.description);

// ❌ TypeScript error - property doesn't exist
t(m.home.subtitle);
```

```typescript
// F12 on m.home.title jumps to the message definition
<h1>{t(m.home.title)}</h1>
```
