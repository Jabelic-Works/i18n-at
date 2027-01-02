# 🚀 Quick Start

Get started with i18n-at in minutes! This guide will walk you through the basic setup and usage.

## Installation

```bash
npm install i18n-at
```

## Step 1: Define Messages

Create your messages right where you use them:

```typescript
// messages.ts
import { defineMessages } from "i18n-at";

export const { messages } = defineMessages({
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
  zh: {
    dashboard: {
      title: "仪表板",
      welcome: "欢迎，{name}！",
    },
  },
});
```

## Step 2: Translate in JavaScript or TypeScript

```ts
import { getI18n } from "i18n-at";
import { messages } from "./messages";

const { t, m } = getI18n(messages, "en");
t(m.dashboard.welcome, { name: "Ada" }); // "Welcome, Ada!"
```

## Optional Next.js integration

Put the message module above next to your page in `app/[locale]/`. Validate the URL locale before calling [`getI18n`](/api/server-functions#geti18n).

```tsx
// app/[locale]/page.tsx
import { notFound } from "next/navigation";
import { getI18n } from "i18n-at";
import { messages } from "./messages";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja" && locale !== "zh") notFound();
  const { t, m } = getI18n(messages, locale); // Type-safe & IDE jumping!

  return (
    <div>
      <h1>{t(m.dashboard.title)}</h1>
      <p>{t(m.dashboard.welcome, { name: "User" })}</p>
    </div>
  );
}
```

### Client Components

In a Client Component, use the [provider](#provider-setup) below to share the locale.

```tsx
// app/[locale]/Dashboard.tsx
"use client";
import { useI18n, useLocale } from "i18n-at/client";
import { messages } from "./messages";

export default function Dashboard() {
  const locale = useLocale();
  const { t, m } = useI18n(messages);

  return (
    <div lang={locale}>
      <h1>{t(m.dashboard.title)}</h1>
      <p>{t(m.dashboard.welcome, { name: "User" })}</p>
    </div>
  );
}
```

### Provider Setup

Put the root layout inside the dynamic segment so it receives the locale.

```tsx
// app/[locale]/layout.tsx
import { notFound } from "next/navigation";
import { I18nClientProvider } from "i18n-at/client";

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja" && locale !== "zh") notFound();
  return (
    <html lang={locale}>
      <body>
        <I18nClientProvider locale={locale}>{children}</I18nClientProvider>
      </body>
    </html>
  );
}
```

## 🎉 That's It!

Use the message tree to discover the available translations.

- ✅ **Parameter checking** - TypeScript checks required parameters for message literals
- ✅ **IDE jumping** - Press F12 on any message to jump to its definition
- ✅ **Co-location** - Messages are defined where they're used
- ✅ **Auto-completion** - Full IntelliSense support for all your messages
