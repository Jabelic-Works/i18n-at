# クライアント関数

React のフックと Provider は `i18n-at/client` からインポートします。このエントリからは[コア関数](./core-functions)と型もインポートできます。

## I18nClientProvider

子コンポーネントで現在のロケールを共有します。`useI18n` や `useLocale` を呼ぶコンポーネントの上位に配置してください。

### 引数

- `locale` にはメッセージで定義したロケールを文字列で渡します。この値を変えると表示言語が切り替わります。
- `children` には React ノードを渡します。各コンポーネントは最も近い Provider の値を読み取ります。

### 例

Next.js App Router のレイアウトでは、[ルートパラメータを `await`](https://nextjs.org/docs/app/api-reference/file-conventions/layout#params-optional) し、URL から受け取ったロケールを検証してから Provider に渡します。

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

### 構文

`useI18n(messages, interpolationFormat?)` は Provider からロケールを取得します。サーバーコンポーネントでは [`getI18n`](./server-functions#geti18n) を使います。

### パラメータ

- `messages` には、`defineMessages` の戻り値から取り出した `messages` など、言語ごとのメッセージを渡します。
- `interpolationFormat` の既定値は `"legacy"`（`{name}`）です。[組み込みの文字列形式やフォーマッター](./types#translationformat)を指定できます。同じメッセージをサーバーとクライアントで表示する場合は、両方で同じ形式を指定してください。

### 戻り値

- `m` は現在の言語のメッセージです。
- `t` はメッセージやパスを受け取る翻訳関数です。[`TranslateFn`](./types#translatefn) は、選択される可能性があるすべての言語で必要な引数を推論します。

### 例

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

### 状態管理との組み合わせ

第 2 引数に [`mf1`](/ja-jp/essentials/message-format-syntax#icu-messageformat-1) を渡すと、件数が変わるたびに英語の単数形と複数形を切り替えられます。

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

### 構文

`useLocale()` は `I18nClientProvider` から現在のロケールを取得します。Provider がない場合やロケールが空文字列の場合は、`useLocale` と `useI18n` のどちらも例外を投げます。

### 戻り値

ロケールを文字列で返します。`useLocale<"en" | "ja">()` のように型引数を指定すると、TypeScript 上の戻り値の型だけが絞り込まれます。外部から受け取った値は Provider に渡す前に検証してください。

### 例

```tsx
"use client";

import { useLocale } from "i18n-at/client";

export function LocaleDisplay() {
  const locale = useLocale();
  return <span lang={locale}>{locale}</span>;
}
```

## LocaleContext

`LocaleContext` は Provider が使う React コンテキストです。Provider の外で `useContext(LocaleContext)` を呼ぶと `null` を返します。ロケールが必須のコンポーネントでは `useLocale()` を使ってください。
