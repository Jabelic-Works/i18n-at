# コア関数

`i18n-at` からインポートできます。React や Next.js は不要です。

## getI18n

`getI18n(messages, locale, interpolationFormat?)` は、選択したロケールのメッセージ `m` と翻訳関数 `t` を返します。
`t` は文字列をドット区切りのパスとして検索し、見つからない場合は入力文字列をそのまま補間に使います。既定の形式は `legacy`（`{name}`）です。

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({ en: { hello: "Hello, {name}!" } });
const { t, m } = getI18n(messages, "en");
t(m.hello, { name: "Ada" }); // "Hello, Ada!"
```

## defineMessages

複数のロケールをサポートした型安全なメッセージ定義を作成します。

### 構文

```typescript
function defineMessages<const T extends MessageNode, const L extends string>(
  messages: Messages<T, L>
): { messages: Messages<T, L> };
```

### パラメータ

- `messages`: 各ロケールのメッセージ定義を含むオブジェクト

### 戻り値

以下を含むオブジェクト：

- `messages`: 完全な型情報を持つ元のメッセージオブジェクト

### 例

```typescript
import { at, defineMessages } from "i18n-at";

const { messages } = defineMessages({
  en: {
    greeting: "Hello, {name}!",
    farewell: "Goodbye!",
  },
  ja: {
    greeting: "こんにちは、{name}さん！",
    farewell: "さようなら！",
  },
});

// 特定のロケールのメッセージを抽出
const enMessages = at("en", messages); // { greeting: "Hello, {name}!", farewell: "Goodbye!" }
const jaMessages = at("ja", messages); // { greeting: "こんにちは、{name}さん！", farewell: "さようなら！" }
```

### 型安全性

この関数は完全な型推論を提供します：

```typescript
const { messages } = defineMessages({
  en: {
    user: {
      name: "Name",
      email: "Email",
    },
  },
});

// TypeScriptが正確な構造を認識
type MessageType = typeof messages;
```

## defineI18nConfig

型安全性とヘルパー関数を備えた i18n 設定オブジェクトを作成します。

### 構文

```typescript
function defineI18nConfig<T extends Record<string, LocaleConfig>>(
  config: I18nConfig<T>
): ConfigResult<T>;
```

### 例

```typescript
import { defineI18nConfig } from "i18n-at";

export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
  fallbackLocale: "en",
  interpolationFormat: "intl",
});

// 生成されたプロパティ
i18nConfig.localeKeys; // ["en", "ja"]
i18nConfig.isValidLocale("en"); // true
i18nConfig.getLocaleConfig("en"); // { name: "English" }
```

## at

メッセージ定義から特定のロケールのメッセージを抽出します。

### 構文

```typescript
function at<T extends Messages, K extends keyof T>(
  locale: K,
  messages: T
): T[K];
```

### 例

```typescript
import { defineMessages, at } from "i18n-at";

const { messages } = defineMessages({
  en: { welcome: "Welcome!" },
  ja: { welcome: "ようこそ！" },
});

// スタンドアロンのat関数を使用
const enMessages = at("en", messages); // { welcome: "Welcome!" }
const jaMessages = at("ja", messages); // { welcome: "ようこそ！" }
```
