# コア関数

`i18n-at` からインポートできます。React や Next.js は不要です。

## getI18n

`getI18n(messages, locale, interpolationFormat?)` は、選択したロケールのメッセージ `m` と翻訳関数 `t` を返します。
`t` はドット区切りのパスを各階層に直接定義されたキーから検索します。見つからない場合は入力文字列をそのまま補間に使います。既定の形式は `legacy`（`{name}`）です。

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({ en: { hello: "Hello, {name}!" } });
const { t, m } = getI18n(messages, "en");
t(m.hello, { name: "Ada" }); // "Hello, Ada!"
```

`locale` には `messages` のキーを指定します。第 3 引数には[組み込みの文字列形式やインポートしたフォーマッター](./types#translationformat)を渡せます。

`m` の各末端の値は文字列です。`t` は受け取った文字列を一度だけパスとして検索するため、訳文が別のキーと一致すると、そのキーの訳文が返ります。次の例で `label` の訳文をそのまま補間するには `t("label")` を使います。

```ts
import { getI18n } from "i18n-at";

const { t, m } = getI18n({ en: { label: "save", save: "Save changes" } }, "en");
m.label;     // "save"
t(m.label);  // "Save changes"
t("label");  // "save"
```

## defineMessages

複数のロケールをサポートした型安全なメッセージ定義を作成します。

### 構文

```typescript
function defineMessages<const Catalog extends Messages>(
  messages: Catalog
): { messages: Catalog };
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

言語ごとに文字列リテラルの型を保持します。型を明示する `defineMessages<Tree, Locales>(...)` も使えます。

```typescript
import { defineMessages } from "i18n-at";

const { messages } = defineMessages({
  en: {
    user: {
      name: "Name",
      email: "Email",
    },
  },
});

type UserName = typeof messages.en.user.name; // "Name"
```

## defineI18nConfig

型安全性とヘルパー関数を備えた i18n 設定オブジェクトを作成します。

### 構文

`defineI18nConfig(config)` は、[設定](./types#i18nconfig)に指定したロケールと補間形式を推論します。補間形式の既定値は `"legacy"` です。ロケールの選択はアプリ側で行います。`fallbackLocale` の使い方は[設定](/ja-jp/essentials/configuration#fallbacklocale)を参照してください。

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
