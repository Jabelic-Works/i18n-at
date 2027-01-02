# Solid

Solid 1.9 と 2 では `i18n-at/solid` を使えます。ロケールは Provider ごとに独立しています。

## createI18n

`createI18n({ messages, locale, interpolationFormat? })` は `{ I18nProvider, useI18n }` を返します。既定の `locale` は `messages` のキーから選びます。補間形式の既定値は `"legacy"` です。`interpolationFormat` には[組み込みの文字列形式やインポートしたフォーマッター](./types#translationformat)を指定できます。

## I18nProvider

`initialLocale` を指定すると、その Provider の初期ロケールを変更できます。この例では日本語で表示が始まります。別の Provider で `initialLocale` を省略すると英語で始まります。

```tsx
import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/solid";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "{name}さん、こんにちは！" },
});

const { I18nProvider, useI18n } = createI18n({ messages, locale: "en" });

function Greeting() {
  const { locale, setLocale, m, t } = useI18n();
  return (
    <div>
      <p>{t(m().greeting, { name: "Ada" })}</p>
      <button onClick={() => setLocale(locale() === "en" ? "ja" : "en")}>
        {locale() === "en" ? "日本語" : "English"}
      </button>
    </div>
  );
}

export function App() {
  return (
    <I18nProvider initialLocale="ja">
      <Greeting />
    </I18nProvider>
  );
}
```

## useI18n

同じ `createI18n` が返した `I18nProvider` の内側で `useI18n()` を呼びます。外側で呼ぶと例外が発生します。言語の変更を表示に反映するため、`locale()` と `m()` は JSX の中で読み取ってください。

| 戻り値 | 使い方 |
| --- | --- |
| `locale()` | 現在のロケールを取得する |
| `setLocale(next)` | `messages` で定義したロケールに切り替える |
| `m()` | 現在の言語のメッセージを取得する |
| `t` | `t("greeting", { name: "Ada" })` のようにメッセージやパスを指定して翻訳する |

非同期のコンテンツを扱う例は [Vite + Solid のサンプル](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-solid/README.md)を参照してください。
