# Server Components

## Basic Usage

Use [`getI18n`](/api/server-functions#geti18n) with the locale for the current request. In Next.js App Router, [await `params`](https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional) and handle unsupported locales before translating. For example, `/ja` renders a Japanese greeting and `/fr` returns a 404.

```tsx
// app/[locale]/page.tsx
import { notFound } from "next/navigation";
import { getI18n } from "i18n-at/server";

const messages = {
  en: { title: "Home", description: "Welcome, {name}!" },
  ja: { title: "ホーム", description: "{name}さん、ようこそ！" },
} as const;

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") notFound();
  const { t, m } = getI18n(messages, locale);

  return (
    <main>
      <h1>{t(m.title)}</h1>
      <p>{t(m.description, { name: "Ada" })}</p>
    </main>
  );
}
```

## Best Practices

### 1. Prefer Server Components

Render static text on the server. For an interactive control, wrap its [Client Component](./client-components) in an [`I18nClientProvider`](/api/client-functions#i18nclientprovider) with the same locale. Keep the client catalog small by including only the messages the control needs.

### 2. Message Co-location

Keep a page’s messages next to its component. Once the route has checked the locale, pass it down as a typed prop.

```ts
// app/[locale]/about/messages.ts
import { defineMessages } from "i18n-at";

export const { messages } = defineMessages({
  en: { title: "About us" },
  ja: { title: "私たちについて" },
});
```

```tsx
// app/[locale]/about/About.tsx
import { getI18n } from "i18n-at/server";
import { messages } from "./messages";

export function About({ locale }: { locale: keyof typeof messages }) {
  const { t, m } = getI18n(messages, locale);
  return <h1>{t(m.title)}</h1>;
}
```

### 3. Dynamic Route Handling

In a route such as `/ja/products/42`, use `locale` to select the language and `id` as a translation parameter. The heading reads `商品番号 42`.

```tsx
// app/[locale]/products/[id]/page.tsx
import { notFound } from "next/navigation";
import { getI18n } from "i18n-at/server";

const messages = {
  en: { title: "Product {id}" },
  ja: { title: "商品番号 {id}" },
} as const;

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  if (locale !== "en" && locale !== "ja") notFound();
  const { t, m } = getI18n(messages, locale);
  return <h1>{t(m.title, { id })}</h1>;
}
```
