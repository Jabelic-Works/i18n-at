# スタートガイド

まずは JavaScript または TypeScript だけで翻訳してみましょう。

## 基本セットアップ

### 1. 最初のメッセージを作成

アプリケーション用のメッセージを定義します：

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

### 2. 翻訳する

```ts
import { getI18n } from "i18n-at";
import { messages } from "./messages";

const { t, m } = getI18n(messages, "ja");
t(m.home.title); // "i18n-atへようこそ"
```

ロケールを切り替えるときは、新しいロケールで `getI18n` を呼びます。各呼び出しは独立しているため、リクエストごとに異なる言語を使えます。

## Vue でロケールを切り替える（任意）

Vue 3.5 では `i18n-at/vue` をプラグインとして登録できます。`createI18n` が返す `useI18n` はメッセージとロケールの型を引き継ぎます。SSR でもロケールはアプリごとに独立します。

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

テンプレートでは `m` と `locale` が自動で展開されます。スクリプトでは `t(m.value.home.title)` と書き、`locale.value` に代入します。補間形式は `createI18n` の `interpolationFormat` で指定できます。

### Nuxt で使う

[Nuxt のサンプル](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nuxt-app/README.md)では、`app/plugins/i18n.ts` でプラグインを登録します。ページを描画する前に URL からロケールを設定するため、サーバーが返す最初の HTML に翻訳済みの挨拶が含まれます。

### プラグインを使わずに切り替える

Vue では、翻訳結果を `computed` で定義すると、`locale` が変わるたびに表示が更新されます。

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

## React と Next.js での利用（任意）

### Server Components で使用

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

### Client Components 用のプロバイダーを設定

`useI18n`や`useLocale`フックを使った Client Components を使用する予定の場合、ロケールプロバイダーを設定する必要があります：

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

### Client Components で使用

Client Components では、上の例のように`I18nClientProvider`を設定していることを確認してください：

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

**重要**: `useI18n`と`useLocale`フックは現在のロケールにアクセスするために`I18nClientProvider`が必要です。プロバイダーがないと、これらのフックは動作しません。

## Solid でロケールを切り替える（任意）

Solid 1.9 または 2 では、`i18n-at/solid` からメッセージの型を引き継ぐ Provider と `useI18n` を作成できます。ロケールの変更を反映するには JSX 内で `m()` と `locale()` を呼び出します。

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

ロケールは Provider ごとに独立します。SSR では `<I18nProvider initialLocale="ja">` のようにリクエストごとの初期値を渡せます。補間形式は `createI18n` の `interpolationFormat` で指定できます。

[Solid 2 のサンプル](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-solid/README.md) では、非同期の `createMemo` で選択した言語の地名を取得します。初回は `<Loading>` で翻訳済みの読み込みメッセージを表示します。言語の切り替え中は現在の挨拶を残し、`isPending` で読み込み中であることを伝えます。

## 主要機能

### 型安全性

m は型が効いているので型補完やコードジャンプが可能です：

```typescript
const { t, m } = useI18n(messages);

// ✅ TypeScriptがこれらの存在を認識
t(m.home.title);
t(m.home.description);

// ❌ TypeScriptエラー - プロパティが存在しない
t(m.home.subtitle);
```

```typescript
// m.home.titleでF12キーを押すとメッセージ定義にジャンプ
<h1>{t(m.home.title)}</h1>
```
