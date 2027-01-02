# Lazy Loading

Optimize bundle size by loading translations only when needed.

## Dynamic Imports

List the available imports by locale. Each module exports the messages for one language.

```ts
// app/[locale]/products/en.ts
export default { title: "Products" } as const;
```

```ts
// app/[locale]/products/ja.ts
export default { title: "商品" } as const;
```

## Route-Based Splitting

In Next.js, read the route parameters and check the locale before loading its dictionary.

```tsx
// app/[locale]/products/page.tsx
import { notFound } from "next/navigation";
import { getI18n } from "i18n-at/server";

const loaders = { en: () => import("./en"), ja: () => import("./ja") };

export default async function ProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") notFound();
  const { default: copy } = await loaders[locale]();
  const { t, m } = getI18n({ [locale]: copy }, locale);
  return <h1>{t(m.title)}</h1>;
}
```

## Feature-Based Splitting

In React, load a feature together with its catalog. Call the hook at the top level of the component that mounts once loading finishes.

```tsx
// CheckoutForm.tsx
"use client";

import { useI18n } from "i18n-at/client";

const messages = {
  en: { title: "Checkout" },
  ja: { title: "お支払い" },
} as const;

export default function CheckoutForm() {
  const { t, m } = useI18n(messages);
  return <form><h2>{t(m.title)}</h2></form>;
}
```

## Suspense Integration

Load the module when the checkout opens. An ancestor [provider](/api/client-functions#i18nclientprovider) supplies the locale.

```tsx
// Cart.tsx
"use client";

import { lazy, Suspense } from "react";
import { Loading } from "./Loading";

const CheckoutForm = lazy(() => import("./CheckoutForm"));

export function Cart({ open }: { open: boolean }) {
  if (!open) return null;
  return (
    <Suspense fallback={<Loading />}>
      <CheckoutForm />
    </Suspense>
  );
}
```

## Progressive Enhancement

Keep the loading label in a small catalog. The loading indicator and the form read the same locale from the surrounding provider.

```tsx
// Loading.tsx
"use client";

import { useI18n } from "i18n-at/client";

const messages = {
  en: { loading: "Loading…" },
  ja: { loading: "読み込み中…" },
} as const;

export function Loading() {
  const { t, m } = useI18n(messages);
  return <p role="status">{t(m.loading)}</p>;
}
```

## Bundle Analysis

Monitor your bundle size impact:

```typescript
// webpack.config.js or next.config.js
module.exports = {
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // Split translation chunks
      config.optimization.splitChunks.cacheGroups.translations = {
        test: /messages[\\/]/,
        name: "translations",
        chunks: "async",
      };
    }
    return config;
  },
};
```

## Best Practices

### 1. Strategic Splitting

Split messages based on:

- **Route boundaries** - Each route loads its own messages
- **Feature boundaries** - Large features load independently
- **User journey** - Load messages as users progress

### 2. Preloading

Preload messages for likely next steps:

```typescript
// Preload checkout messages when user adds to cart
function AddToCartButton() {
  const handleClick = () => {
    // Add to cart logic

    // Preload checkout messages
    void import("./CheckoutForm");
  };

  return <button onClick={handleClick}>Add to Cart</button>;
}
```

### 3. Caching Strategy

Implement caching for loaded messages:

```typescript
const messageCache = new Map();

export async function getCachedMessages(locale: string, feature: string) {
  const cacheKey = `${locale}-${feature}`;

  if (messageCache.has(cacheKey)) {
    return messageCache.get(cacheKey);
  }

  const messages = await import(`./messages/${locale}/${feature}`);
  messageCache.set(cacheKey, messages.default);

  return messages.default;
}
```

## Performance Tips

1. **Keep core messages small** - Include only essential UI text
2. **Use code splitting** - Let bundlers optimize chunk sizes
3. **Monitor bundle size** - Track the impact of translations
4. **Consider SSG/SSR** - Server-render translated content when possible
