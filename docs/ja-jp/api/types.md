# 型定義

i18n-at の完全な型リファレンスです。

## コア型

### MessageNode

```typescript
interface MessageNode {
  [key: string]: string | MessageNode;
}
```

メッセージ構造のベースインターフェイスです。

### Messages

```typescript
type Messages<T extends MessageNode = MessageNode, TLocales extends string = string> = {
  [L in TLocales]: T;
};
```

複数のロケールにわたってメッセージを定義するための型です。

### TranslateFn

`TranslateFn` は翻訳関数 `t` の型です。パスやメッセージが文字列リテラルの場合、メッセージと補間形式から必要な引数を推論します。型が `string` の入力は実行時に検査します。`t` は本文も受け付けるため、`TranslateFn<"save">` と指定しても未知の文字列は型エラーになりません。詳細は[変数の補間](/ja-jp/essentials/interpolation)を参照してください。

### ExtractLocaleMessage

```typescript
type ExtractLocaleMessage<
  TMessages extends Messages<MessageNode, string>,
  TLocale extends string
> = TLocale extends keyof TMessages ? TMessages[TLocale] : never;
```

特定のロケールのメッセージ型を抽出します。

## 設定型

### LocaleConfig

```typescript
interface LocaleConfig {
  name: string;
}
```

ロケールごとに表示名を指定します。`defineI18nConfig` に渡した `direction` などの追加情報も保持されます。

### I18nConfig

```typescript
interface I18nConfig<
  TLocales extends Record<string, LocaleConfig>,
  Format extends TranslationFormat = InterpolationFormat,
> {
  locales: TLocales;
  defaultLocale: keyof TLocales;
  fallbackLocale?: keyof TLocales;
  interpolationFormat?: Format;
}
```

`I18nConfig<Locales>` の補間形式は、従来どおり文字列です。`defineI18nConfig` にフォーマッターを渡すと、その型が推論されます。型を明示する場合は第 2 型引数に指定します。

```ts
import type { I18nConfig } from "i18n-at";
import { mf1 } from "i18n-at/mf1";

const locales = { en: { name: "English" } };
const config: I18nConfig<typeof locales, typeof mf1> = {
  locales,
  defaultLocale: "en",
  interpolationFormat: mf1,
};
```

### InterpolationFormat

```ts
type InterpolationFormat = "none" | "intl" | "legacy" | "double";
```

文字列モードだけを受け取る関数に使います。`getI18n` と `useI18n` では、メッセージ型を明示しても `"intl" | "none"` には文字列モードの引数だけが適用されます。

### TranslationFormat

```ts
import type { InterpolationFormat } from "i18n-at";
import type { mf1 } from "i18n-at/mf1";
import type { mf2 } from "i18n-at/mf2";

type TranslationFormat = InterpolationFormat | typeof mf1 | typeof mf2;
```

文字列モードと、インポートしたフォーマッターの両方を受け取る場合に使います。

### ExtractLocales

```typescript
type ExtractLocales<T> = T extends I18nConfig<infer U, TranslationFormat> ? keyof U : never;
```

設定からロケールのユニオン型を抽出します。

### ExtractDefaultLocale

```typescript
type ExtractDefaultLocale<T> = T extends I18nConfig<infer U, TranslationFormat>
  ? T["defaultLocale"]
  : never;
```

設定からデフォルトロケールを抽出します。

### ExtractConfigLocales

```typescript
type ExtractConfigLocales<T> = T extends ReturnType<
  typeof defineI18nConfig<infer U extends Record<string, LocaleConfig>>
>
  ? keyof U
  : never;
```

`defineI18nConfig` の戻り値からロケールのユニオン型を取り出します。メッセージから直接取り出す場合は `keyof typeof messages` を使います。

```ts
import { defineI18nConfig, type ExtractConfigLocales } from "i18n-at";

const config = defineI18nConfig({
  locales: { en: { name: "English" }, ja: { name: "日本語" } },
  defaultLocale: "en",
});
type AppLocale = ExtractConfigLocales<typeof config>; // "en" | "ja"
```
