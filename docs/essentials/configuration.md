# Configuration

<div v-pre>

## Type-Safe Locale Definition

`defineI18nConfig` infers locale and format types and returns three runtime helpers, `localeKeys`, `isValidLocale` and `getLocaleConfig`. Pass the selected locale and format to `getI18n` in your app.

```typescript
// i18nconfig.ts
import { defineI18nConfig } from "i18n-at";

export const i18nConfig = defineI18nConfig({
  locales: {
    "en-US": { name: "English" },
    "ja-JP": { name: "日本語" },
    "zh-CN": { name: "中文" },
  },
  defaultLocale: "en-US",
});
```

## Type Definition Options

### locales

Define the supported locales for type inference:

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

#### LocaleConfig Properties

- `name` (required): Display name for the locale
- Add application metadata such as `direction` to individual locale entries. `getLocaleConfig` returns the values you provide.

### defaultLocale

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en", // Must be one of the locale keys
});
```

### fallbackLocale

`fallbackLocale` is optional. Here the app uses it when the requested locale is unavailable. If a key is missing in the selected language, `getI18n` interpolates the input string. It does not search another language automatically.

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

### interpolationFormat

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
  interpolationFormat: "legacy", // Default: "legacy"
});
```

#### Interpolation Formats

- `"legacy"`: `{name}` - Traditional format
- `"intl"`: `{$name}` - Current i18n-at format (recommended)
- `"double"`: `{{name}}` - Double brace format
- `"none"`: No interpolation support
- For [ICU MessageFormat 1 (MF1)](./message-format-syntax#icu-messageformat-1), import `mf1` from `i18n-at/mf1` and set `interpolationFormat: mf1`.
- For [MessageFormat 2 (MF2)](./message-format-syntax#messageformat-2), import `mf2` from `i18n-at/mf2` and set `interpolationFormat: mf2`.

## Generated Properties

`defineI18nConfig` automatically generates helpful properties:

```typescript
export const i18nConfig = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
});

// Generated properties:
i18nConfig.localeKeys; // ["en", "ja"]
i18nConfig.isValidLocale("en"); // true
i18nConfig.isValidLocale("fr"); // false
i18nConfig.getLocaleConfig("en"); // { name: "English" }
```

### localeKeys

Array of all defined locale keys:

```typescript
const supportedLocales = i18nConfig.localeKeys;
// ["en", "ja"]
```

### isValidLocale

`isValidLocale` narrows a string to a key defined directly on `locales`. Inherited properties such as `toString` are ignored.

```typescript
function handleLocale(locale: string) {
  if (i18nConfig.isValidLocale(locale)) {
    // TypeScript knows locale is valid here
    const config = i18nConfig.getLocaleConfig(locale);
    console.log(`Using ${config.name}`);
  } else {
    // Handle unsupported locale
    console.log("Locale not supported");
  }
}
```

### getLocaleConfig

Get the configuration for a specific locale:

```typescript
const enConfig = i18nConfig.getLocaleConfig("en");
// { name: "English" }
```

## Type Safety

The configuration provides full type safety:

```typescript
// Extract locale types
type SupportedLocale = ExtractConfigLocales<typeof i18nConfig>;
// "en" | "ja"

// Use in function parameters
function translate(locale: SupportedLocale, key: string) {
  // Implementation
}

// TypeScript will enforce valid locales
translate("en", "welcome"); // ✅ Valid
translate("fr-FR", "welcome"); // ❌ TypeScript error
```

## Integration with Next.js

Use the configuration with Next.js routing:

```typescript
// next.config.js
import { i18nConfig } from "./i18nconfig";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Generate static pages for all locales
  generateStaticParams: () =>
    i18nConfig.localeKeys.map((locale) => ({ locale })),
};

export default nextConfig;
```

## Example: Complete Type Definition

```typescript
// i18nconfig.ts
import { defineI18nConfig, type ExtractConfigLocales } from "i18n-at";

export const i18nConfig = defineI18nConfig({
  locales: {
    en: {
      name: "English",
    },
    ja: {
      name: "日本語",
    },
    ar: {
      name: "العربية",
    },
  },
  defaultLocale: "en",
  fallbackLocale: "en",
  interpolationFormat: "intl",
});

// Export types for use throughout the app
export type AppLocale = ExtractConfigLocales<typeof i18nConfig>;
export type AppLocaleConfig = (typeof i18nConfig.locales)[AppLocale];
```

</div>
