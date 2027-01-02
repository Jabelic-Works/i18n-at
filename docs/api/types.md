# Type Definitions

Complete type reference for i18n-at.

## Core Types

### MessageNode

```typescript
interface MessageNode {
  [key: string]: string | MessageNode;
}
```

Base interface for message structure.

### Messages

```typescript
type Messages<T extends MessageNode = MessageNode, TLocales extends string = string> = {
  [L in TLocales]: T;
};
```

Type for defining messages across multiple locales.

### TranslateFn

`TranslateFn` is the type of `t`. Literal paths and message text let TypeScript infer required parameters for the selected format. A dynamic `string` is checked at runtime. Because `t` also accepts literal text, even `TranslateFn<"save">` accepts other strings. See [Variable interpolation](/essentials/interpolation).

### ExtractLocaleMessage

```typescript
type ExtractLocaleMessage<
  TMessages extends Messages<MessageNode, string>,
  TLocale extends string
> = TLocale extends keyof TMessages ? TMessages[TLocale] : never;
```

Extracts message type for a specific locale.

## Configuration Types

### LocaleConfig

```typescript
interface LocaleConfig {
  name: string;
}
```

Each locale requires a display name. Pass extra metadata such as `direction` through `defineI18nConfig` to preserve it.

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

`I18nConfig<Locales>` keeps the built-in string modes by default. `defineI18nConfig` infers a formatter when you pass one. Use the second type argument when annotating the configuration yourself.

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

Use this type for functions that accept the built-in string modes. When you pass `"intl" | "none"` to `getI18n` or `useI18n`, even with explicit message types, TypeScript checks only string interpolation.

### TranslationFormat

```ts
import type { InterpolationFormat } from "i18n-at";
import type { mf1 } from "i18n-at/mf1";
import type { mf2 } from "i18n-at/mf2";

type TranslationFormat = InterpolationFormat | typeof mf1 | typeof mf2;
```

Use this type when accepting both string modes and imported formatters.

### ExtractLocales

```typescript
type ExtractLocales<T> = T extends I18nConfig<infer U, TranslationFormat> ? keyof U : never;
```

Extracts locale union from configuration.

### ExtractDefaultLocale

```typescript
type ExtractDefaultLocale<T> = T extends I18nConfig<infer U, TranslationFormat>
  ? T["defaultLocale"]
  : never;
```

Extracts default locale from configuration.

### ExtractConfigLocales

```typescript
type ExtractConfigLocales<T> = T extends ReturnType<
  typeof defineI18nConfig<infer U extends Record<string, LocaleConfig>>
>
  ? keyof U
  : never;
```

Extracts the locale union from the result of `defineI18nConfig`. To derive it directly from the catalog, use `keyof typeof messages`.

```ts
import { defineI18nConfig, type ExtractConfigLocales } from "i18n-at";

const config = defineI18nConfig({
  locales: { en: { name: "English" }, ja: { name: "日本語" } },
  defaultLocale: "en",
});
type AppLocale = ExtractConfigLocales<typeof config>; // "en" | "ja"
```
