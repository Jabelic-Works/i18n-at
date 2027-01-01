# 設定

## 型安全なロケール定義

`defineI18nConfig` はロケールと補間形式の型を推論し、実行時に使える `localeKeys`、`isValidLocale`、`getLocaleConfig` を返します。アプリ側でロケールを選び、補間形式と一緒に `getI18n` に渡します。

### オプション

#### locales

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    "en-US": {
      name: "English",
    },
    "ja-JP": {
      name: "日本語",
    },
    "ar-SA": {
      name: "العربية",
    },
  },
  defaultLocale: "en-US",
});
```

#### defaultLocale

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
});
```

#### fallbackLocale

`fallbackLocale` は省略できます。次の例では、要求されたロケールが未登録の場合にアプリが `fallbackLocale` を選びます。選択済みの言語にキーがない場合、`getI18n` は別の言語を自動で検索せず、入力文字列を補間します。

```ts
import { defineI18nConfig, getI18n } from "i18n-at";

const config = defineI18nConfig({
  locales: { en: { name: "English" }, ja: { name: "日本語" } },
  defaultLocale: "ja",
  fallbackLocale: "en",
});
const messages = { en: { title: "Files" }, ja: {} } as const;

function title(requested: string) {
  const locale = config.isValidLocale(requested) ? requested : config.fallbackLocale;
  return getI18n(messages, locale, config.interpolationFormat).t("title");
}

title("fr"); // "Files"
title("ja"); // "title"
```

#### interpolationFormat

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
  interpolationFormat: "legacy", // デフォルト: "legacy"
});
```

#### 補間フォーマット

- `"legacy"`: `{name}`
- `"intl"`: `{$name}`
- `"double"`: <code v-pre>{{name}}</code>
- `"none"`: 補間なし
- [ICU MessageFormat 1（MF1）](./message-format-syntax#icu-messageformat-1) では、`i18n-at/mf1` から `mf1` をインポートし、`interpolationFormat: mf1` を指定します。
- [MessageFormat 2（MF2）](./message-format-syntax#messageformat-2) では、`i18n-at/mf2` から `mf2` をインポートし、`interpolationFormat: mf2` を指定します。

### 生成されるプロパティ

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
});

// 生成されるプロパティ:
i18nConfig.localeKeys; // ["en", "ja"]
i18nConfig.isValidLocale("en"); // true
i18nConfig.isValidLocale("fr"); // false
i18nConfig.getLocaleConfig("en"); // { name: "English" }
```

#### localeKeys

定義されたすべてのロケールキーの配列：

```typescript
const supportedLocales = i18nConfig.localeKeys;
// ["en", "ja"]
```

#### isValidLocale

`isValidLocale` は、文字列の型を `locales` に直接定義したキーに絞り込みます。`toString` などの継承したプロパティは対象外です。

```typescript
function handleLocale(locale: string) {
  if (i18nConfig.isValidLocale(locale)) {
    // ここでTypeScriptはlocaleが有効であることを認識
    const config = i18nConfig.getLocaleConfig(locale);
    console.log(`Using ${config.name}`);
  } else {
    // サポートされていないロケールの処理
    console.log("Locale not supported");
  }
}
```

#### getLocaleConfig

特定のロケールの設定を取得：

```typescript
const enConfig = i18nConfig.getLocaleConfig("en");
// { name: "English" }
```

## 型安全性

```typescript
// ロケール型を抽出
type SupportedLocale = ExtractConfigLocales<typeof i18nConfig>;
// "en" | "ja"

// 関数パラメータで使用
function translate(locale: SupportedLocale, key: string) {
  // 実装
}

// TypeScriptが有効なロケールを強制
translate("en", "welcome"); // ✅ 有効
translate("fr-FR", "welcome"); // ❌ TypeScriptエラー
```
