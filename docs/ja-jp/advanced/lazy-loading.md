# 遅延読み込み

必要なときにのみ翻訳を読み込むことでバンドルサイズを最適化します。

## 動的インポート

読み込むファイルをロケールごとに決めておきます。各ファイルはその言語のメッセージだけをエクスポートします。

```ts
// app/[locale]/products/en.ts
export default { title: "Products" } as const;
```

```ts
// app/[locale]/products/ja.ts
export default { title: "商品" } as const;
```

## ルートベースの分割

Next.js ではルートのパラメータを取得し、対応するロケールに絞ってから辞書を読み込みます。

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

## 機能ベースの分割

React では機能ごとにコンポーネントと辞書を一緒に読み込めます。フックは読み込み後にマウントされるコンポーネントのトップレベルで呼びます。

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

## Suspense 統合

チェックアウト画面を開いたときに初めてモジュールを読み込みます。親の [Provider](/ja-jp/api/client-functions#i18nclientprovider) が現在のロケールを渡します。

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

## プログレッシブエンハンスメント

読み込み中の表示には、小さな辞書を用意します。フォームと同じ Provider の内側で呼ぶと、どちらも同じ言語になります。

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

## バンドル解析

バンドルサイズへの影響を監視：

```typescript
// webpack.config.js または next.config.js
module.exports = {
  webpack: (config, { isServer }) => {
    if (!isServer) {
      // 翻訳チャンクを分割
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

## ベストプラクティス

### 1. 戦略的分割

以下に基づいてメッセージを分割：

- **ルート境界** - 各ルートが独自のメッセージを読み込み
- **機能境界** - 大きな機能が独立して読み込み
- **ユーザージャーニー** - ユーザーが進行するにつれてメッセージを読み込み

### 2. プリロード

次のステップで可能性の高いメッセージを事前読み込み：

```typescript
// ユーザーがカートに追加するときにチェックアウトメッセージを事前読み込み
function AddToCartButton() {
  const handleClick = () => {
    // カートに追加のロジック

    // チェックアウトメッセージを事前読み込み
    void import("./CheckoutForm");
  };

  return <button onClick={handleClick}>Add to Cart</button>;
}
```

### 3. キャッシュ戦略

読み込まれたメッセージのキャッシュを実装：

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

## パフォーマンスのヒント

1. **コアメッセージを小さく保つ** - 必要不可欠な UI テキストのみを含める
2. **コード分割を使用** - バンドラーにチャンクサイズを最適化させる
3. **バンドルサイズを監視** - 翻訳がバンドルサイズに与える影響を追跡
4. **SSG/SSR を検討** - 可能な場合は翻訳されたコンテンツをサーバーレンダリング
