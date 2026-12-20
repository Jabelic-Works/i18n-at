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
