# サーバーコンポーネント

## 基本的な使用方法

[`getI18n`](/ja-jp/api/server-functions#geti18n) にリクエストごとのロケールを渡します。Next.js App Router では [`params` を `await`](https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional) し、翻訳する前に未対応のロケールを処理します。この例では `/ja` に日本語のあいさつを表示し、`/fr` には 404 を返します。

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

## ベストプラクティス

### 1. サーバーコンポーネントを優先

静的な文言はサーバーで描画します。ボタンなどの操作が必要な部分は[クライアントコンポーネント](./client-components)に切り出し、同じロケールを渡した [`I18nClientProvider`](/ja-jp/api/client-functions#i18nclientprovider) で囲みます。クライアントに送るメッセージは、その部品で使うものだけに絞れます。

### 2. メッセージのコロケーション

ページ専用のメッセージをコンポーネントの隣に置きます。ルート側で検証したロケールを、型を指定した props で渡します。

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

### 3. 動的ルートの処理

`/ja/products/42` のような URL では、`locale` で言語を選び、`id` を翻訳の引数として渡します。見出しには `商品番号 42` と表示されます。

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
