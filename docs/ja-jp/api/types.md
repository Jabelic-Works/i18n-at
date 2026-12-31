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
type Messages<T extends MessageNode, TLocales extends string = string> = {
  [L in TLocales]: T;
};
```

複数のロケールにわたってメッセージを定義するための型です。

### TranslateFn

`TranslateFn` は、メッセージと補間形式に応じて第 2 引数のキーを決めます。補間が必要な場合は第 2 引数を省略できません。[変数の補間](/ja-jp/essentials/interpolation)を参照してください。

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
  direction?: "ltr" | "rtl";
  dateFormat?: string;
}
```

単一ロケールの設定です。

### I18nConfig

```typescript
interface I18nConfig<TLocales extends Record<string, LocaleConfig>> {
  locales: TLocales;
  defaultLocale: keyof TLocales;
  fallbackLocale?: keyof TLocales;
  interpolationFormat?: InterpolationFormat;
}
```

完全な i18n 設定です。

### InterpolationFormat

```typescript
import type { icu } from "i18n-at/icu";

type InterpolationFormat = "none" | "intl" | "legacy" | "double" | typeof icu;
```

サポートされている補間フォーマットです。

### ExtractLocales

```typescript
type ExtractLocales<T> = T extends I18nConfig<infer U> ? keyof U : never;
```

設定からロケールのユニオン型を抽出します。

### ExtractDefaultLocale

```typescript
type ExtractDefaultLocale<T> = T extends I18nConfig<infer U>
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

`defineI18nConfig`の結果からロケールのユニオンを抽出します。
