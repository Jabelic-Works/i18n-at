# Client Functions

Import the React hooks and provider from `i18n-at/client`. The same entry point re-exports the [core functions](./core-functions) and types.

## I18nClientProvider

Shares the current locale with descendant components. Put it above any component that calls `useI18n` or `useLocale`.

### Props

- `locale` is a string. Pass a locale present in your messages. Changing this prop switches languages.
- `children` accepts a React node. Each component reads the nearest provider.

### Example

In a Next.js App Router layout, [await the route parameters](https://nextjs.org/docs/app/api-reference/file-conventions/layout#params-optional) and check the requested locale before passing it to the provider.

```tsx
// app/[locale]/layout.tsx
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { I18nClientProvider } from "i18n-at/client";

export default async function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") notFound();
  return (
    <html lang={locale}>
      <body>
        <I18nClientProvider locale={locale}>{children}</I18nClientProvider>
      </body>
    </html>
  );
}
```

## useI18n

### Syntax

`useI18n(messages, interpolationFormat?)` reads the locale from the provider. For a server component, use [`getI18n`](./server-functions#geti18n).

### Parameters

- `messages` is the catalog, for example the `messages` property returned by `defineMessages`.
- `interpolationFormat` defaults to `"legacy"` (`{name}`). It accepts a [string mode or formatter](./types#translationformat). When rendering the same messages on the server and client, select the same format on both sides.

### Returns

- `m` is the current locale’s message tree.
- `t` translates a message or path. Its [`TranslateFn`](./types#translatefn) type accounts for the parameters required across the possible locales.

### Example

```tsx
"use client";

import { defineMessages, useI18n } from "i18n-at/client";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "{name}さん、こんにちは！" },
});

export function Greeting({ name }: { name: string }) {
  const { t, m } = useI18n(messages);
  return <p>{t(m.greeting, { name })}</p>;
}
```

### Combining with State Management

Pass [`mf1`](/essentials/message-format-syntax#icu-messageformat-1) as the second argument to select the singular or plural form as the count changes.

```tsx
"use client";

import { useState } from "react";
import { defineMessages, useI18n } from "i18n-at/client";
import { mf1 } from "i18n-at/mf1";

const { messages } = defineMessages({
  en: { files: "{n, plural, one {# file} other {# files}}", add: "Add file" },
  ja: { files: "{n, number} 件", add: "ファイルを追加" },
});

export function FileCounter() {
  const [n, setCount] = useState(0);
  const { t, m } = useI18n(messages, mf1);
  return (
    <div>
      <p>{t(m.files, { n })}</p>
      <button onClick={() => setCount(count => count + 1)}>{t(m.add)}</button>
    </div>
  );
}
```

## useLocale

### Syntax

`useLocale()` reads the current locale from `I18nClientProvider`. Both hooks throw if the provider is missing or its locale is empty.

### Returns

The locale is a string. A type argument such as `useLocale<"en" | "ja">()` only narrows the TypeScript return type. Validate external values before passing them to the provider.

### Example

```tsx
"use client";

import { useLocale } from "i18n-at/client";

export function LocaleDisplay() {
  const locale = useLocale();
  return <span lang={locale}>{locale}</span>;
}
```

## LocaleContext

`LocaleContext` is the React context used by the provider. Reading it directly with `useContext(LocaleContext)` returns `null` outside the provider. Use `useLocale()` when your component requires a locale.
