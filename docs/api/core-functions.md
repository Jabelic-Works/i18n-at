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

Choose a `locale` from the keys of `messages`. The third argument accepts a [string mode or imported formatter](./types#translationformat).

The leaves of `m` are strings. `t` looks up its input as a path once, even when you pass a value from `m`. If that value matches another key, you get the other key’s translation. Pass `"label"` to translate the original entry in this example.

```ts
import { getI18n } from "i18n-at";

const { t, m } = getI18n({ en: { label: "save", save: "Save changes" } }, "en");
m.label;     // "save"
t(m.label);  // "Save changes"
t("label");  // "save"
```

## defineMessages

Creates type-safe message definitions supporting multiple locales.

### Syntax

```typescript
function defineMessages<const Catalog extends Messages>(
  messages: Catalog
): { messages: Catalog };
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

Each locale retains its string literal types. You can also supply explicit types with `defineMessages<Tree, Locales>(...)`.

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

Creates i18n configuration objects with type safety and helper functions.

### Syntax

`defineI18nConfig(config)` infers the locales and interpolation format from the [configuration](./types#i18nconfig). The format defaults to `"legacy"`. Your app selects the locale. See [configuration](/essentials/configuration#fallbacklocale) for an example using `fallbackLocale`.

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
