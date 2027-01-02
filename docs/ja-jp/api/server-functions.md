# サーバー関数

`i18n-at/server` は `i18n-at` と同じ[関数](./core-functions)と[型](./types)を公開しています。ロケールは呼び出しごとに指定するので、同時に処理するリクエストでも別々の言語を使えます。

## getI18n

### 構文

`getI18n(messages, locale, interpolationFormat?)`

### 引数

- `messages` には言語ごとのメッセージを渡します。
- `locale` は `messages` のキーから選びます。URL やヘッダーから受け取った値は、渡す前に検証してください。
- `interpolationFormat` の既定値は `"legacy"`（`{name}`）です。[組み込みの文字列形式やインポートしたフォーマッター](./types#translationformat)を指定できます。

### 戻り値

`m` は選択した言語のメッセージ、`t` はパスやメッセージ本文を受け取る[翻訳関数](./types#translatefn)です。キーが見つからない場合の動作は[パスの検索](./core-functions#geti18n)を参照してください。

### 例

Next.js App Router では [`params` を `await`](https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional) し、`locale` を `"en" | "ja"` に絞り込みます。この例では `{$name}` を置換するために `"intl"` を指定しています。

```tsx
// app/[locale]/page.tsx
import { notFound } from "next/navigation";
import { defineMessages, getI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { greeting: "Hello, {$name}!" },
  ja: { greeting: "{$name}さん、こんにちは！" },
});

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") notFound();

  const { t, m } = getI18n(messages, locale, "intl");
  return <h1>{t(m.greeting, { name: "Ada" })}</h1>;
}
```
