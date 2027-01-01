# Core Functions

Import these functions from `i18n-at`. They run without React or Next.js.

## getI18n

`getI18n(messages, locale, interpolationFormat?)` returns the selected messages `m` and a translation function `t`.
`t` looks up each segment of a dotted path using only the dictionary’s own keys. If the path is missing, it uses the input string itself. It then interpolates parameters using `legacy` (`{name}`) by default.

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({ en: { hello: "Hello, {name}!" } });
const { t, m } = getI18n(messages, "en");
t(m.hello, { name: "Ada" }); // "Hello, Ada!"
```

## defineMessages

Creates type-safe message definitions supporting multiple locales.

### Syntax

```typescript
function defineMessages<const T extends MessageNode, const L extends string>(
  messages: Messages<T, L>
): { messages: Messages<T, L> };
```

### Parameters

- `messages`: Object containing message definitions for each locale

### Returns

Object containing:

- `messages`: Original message object with full type information

### Example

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

// Extract messages for specific locale
const enMessages = at("en", messages); // { greeting: "Hello, {name}!", farewell: "Goodbye!" }
const jaMessages = at("ja", messages); // { greeting: "こんにちは、{name}さん！", farewell: "さようなら！" }
```

### Type Safety

This function provides complete type inference:

```typescript
const { messages } = defineMessages({
  en: {
    user: {
      name: "Name",
      email: "Email",
    },
  },
});

// TypeScript recognizes the exact structure
type MessageType = typeof messages;
```

## defineI18nConfig

Creates i18n configuration objects with type safety and helper functions.

### Syntax

`defineI18nConfig(config)` infers the locales and interpolation format from the [configuration](./types#i18nconfig). The format defaults to `"legacy"`.

### Example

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

// Generated properties
i18nConfig.localeKeys; // ["en", "ja"]
i18nConfig.isValidLocale("en"); // true
i18nConfig.getLocaleConfig("en"); // { name: "English" }
```

## at

Extracts messages for a specific locale from message definitions.

### Syntax

```typescript
function at<T extends Messages, K extends keyof T>(
  locale: K,
  messages: T
): T[K];
```

### Example

```typescript
import { defineMessages, at } from "i18n-at";

const { messages } = defineMessages({
  en: { welcome: "Welcome!" },
  ja: { welcome: "ようこそ！" },
});

// Use standalone at function
const enMessages = at("en", messages); // { welcome: "Welcome!" }
const jaMessages = at("ja", messages); // { welcome: "ようこそ！" }
```
