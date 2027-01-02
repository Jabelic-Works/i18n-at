# 📚 API Reference

Choose an import path for your application. The core works on its own. Install only the frameworks and formatters you use.

| Import path | When to use it | Public API |
| --- | --- | --- |
| [`i18n-at`](/api/core-functions) | Define messages and translate for a known locale | `defineMessages`, `getI18n`, `at`, `defineI18nConfig` |
| [`i18n-at/server`](/api/server-functions) | Select a locale for each request | Same exports as `i18n-at` |
| [`i18n-at/client`](/api/client-functions) | Read the locale from a React provider | `I18nClientProvider`, `useI18n`, `useLocale`, `LocaleContext` |
| [`i18n-at/vue`](/api/vue) | Share a reactive locale within a Vue app | `createI18n` |
| [`i18n-at/solid`](/api/solid) | Switch locales within a Solid provider | `createI18n` |
| [`i18n-at/mf1`](/essentials/message-format-syntax#icu-messageformat-1) | ICU MessageFormat 1, available since 0.6.0 | `mf1`, `createMf1` |
| [`i18n-at/mf2`](/essentials/message-format-syntax#messageformat-2) | MessageFormat 2, available since 0.7.0 with `messageformat@^4.1.0` | `mf2`, `createMf2` |

## Core Package (`i18n-at`)

### `getI18n(messages, locale, interpolationFormat?)`

[`getI18n`](/api/core-functions#geti18n) returns `m`, the selected message tree, and `t`, the translation function. Pass a literal locale to infer the messages for that locale alone.

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "{name}さん、こんにちは！" },
});

const { t, m } = getI18n(messages, "ja");
t(m.greeting, { name: "Ada" }); // "Adaさん、こんにちは！"
```

### `defineI18nConfig(config)`

[`defineI18nConfig`](/api/core-functions#definei18nconfig) returns your settings, `localeKeys`, `isValidLocale` and `getLocaleConfig`. Pass the chosen locale and format to the translator explicitly.

### `defineMessages(messages)`

[`defineMessages`](/api/core-functions#definemessages) returns `{ messages }` and preserves each locale’s literal values for inference.

### `at(locale, messages)`

[`at`](/api/core-functions#at) selects one locale’s messages. For the example above, `at("ja", messages)` returns `messages.ja`.

### Available Types

See [Type definitions](/api/types) for the public types and [type extraction utilities](#type-extraction-utilities) for examples.

## Server Package (`i18n-at/server`)

### `getI18n(messages, locale, interpolationFormat?)` {#geti18n-messages-locale}

Validate the locale from the request before translating. The [server example](/api/server-functions#geti18n) uses Next.js route parameters.

### Available Functions

`i18n-at/server` re-exports the [core functions](/api/core-functions) and types.

## Client Package (`i18n-at/client`)

### `useI18n(messages, interpolationFormat?)` {#usei18n-messages}

[`useI18n`](/api/client-functions#usei18n) returns `{ t, m }` for the nearest React provider’s locale. Pass the same format you use on the server.

### `useLocale()`

[`useLocale`](/api/client-functions#uselocale) reads the current locale string.

### `I18nClientProvider`

[`I18nClientProvider`](/api/client-functions#i18nclientprovider) shares a locale with its descendants. Change its `locale` prop to switch languages.

### `LocaleContext`

[`LocaleContext`](/api/client-functions#localecontext) is the underlying React context. Its default value is `null`.

### Available Functions & Components

This entry point exports the React APIs above and the core exports. For other frameworks, see [Vue](/api/vue) and [Solid](/api/solid).

## Type Utilities

### Configuration Types

#### `LocaleConfig`

[`LocaleConfig`](/api/types#localeconfig) requires a display name for each locale.

#### `I18nConfig<TLocales>`

[`I18nConfig`](/api/types#i18nconfig) accepts string modes by default. A second type argument selects a formatter.

#### `InterpolationFormat`

[`InterpolationFormat`](/api/types#interpolationformat) covers `"legacy"`, `"intl"`, `"double"` and `"none"`.

#### `TranslationFormat`

[`TranslationFormat`](/api/types#translationformat) also accepts the imported `mf1` and `mf2` objects.

### Message Types

#### `MessageNode`

A [`MessageNode`](/api/types#messagenode) is an object whose values are strings or nested message objects.

#### `Messages<T, TLocales>`

[`Messages`](/api/types#messages) maps locale keys to message trees.

#### `TranslateFn`

[`TranslateFn`](/api/types#translatefn) infers required parameters from the message text and format.

### Type Extraction Utilities

```ts
import { defineI18nConfig, defineMessages } from "i18n-at";
import type {
  ExtractConfigLocales, ExtractDefaultLocale, ExtractLocaleMessage, ExtractLocales,
} from "i18n-at";

const config = defineI18nConfig({
  locales: { en: { name: "English" }, ja: { name: "日本語" } },
  defaultLocale: "en",
});
const { messages } = defineMessages({
  en: { greeting: "Hello" },
  ja: { greeting: "こんにちは" },
});

type AppLocale = ExtractConfigLocales<typeof config>; // "en" | "ja"
type Locales = ExtractLocales<typeof config>; // "en" | "ja"
type DefaultLocale = ExtractDefaultLocale<typeof config>; // "en"
type English = ExtractLocaleMessage<typeof messages, "en">; // typeof messages.en
```

#### `ExtractConfigLocales<T>`

Use the result of `defineI18nConfig`. To get the locales directly from a message catalog, use `keyof typeof messages`.

#### `ExtractLocales<T>`

Reads the keys of the configuration’s `locales` object.

#### `ExtractDefaultLocale<T>`

Reads the type of `defaultLocale`.

#### `ExtractLocaleMessage<T, TLocale>`

Selects the message tree for one locale in the catalog.

## Message Interpolation

The default `"legacy"` mode uses `{name}`. For `{$name}` substitution, pass `"intl"`. See [Variable interpolation](/essentials/interpolation) for all four modes and [Message format syntax](/essentials/message-format-syntax) for MF1 and MF2.

## TypeScript Integration

Use `m.greeting` for editor completion and navigation to the declaration. Known paths such as `t("greeting", { name: "Ada" })` also infer parameters. An arbitrary string is valid input because `t` can translate literal text. See [how path lookup works](/api/core-functions#geti18n).
