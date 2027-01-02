# TypeScript Support

TypeScript infers locales, property names and required parameters from the message catalog.

## Type-Safe Message Access

Use `m` to catch misspelled properties. A string passed to `t` can also be literal text, so a misspelled path may compile.

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: {
    user: {
      profile: {
        name: "Name",
        email: "Email",
      },
    },
  },
});

const { t, m } = getI18n(messages, "en");

// ✅ TypeScript provides autocomplete for all paths
t(m.user.profile.name);
t(m.user.profile.email);

// @ts-expect-error TypeScript error - property doesn't exist
t(m.user.profile.phone);
//               ^^^^^ Property 'phone' does not exist
```

## Parameter Type Safety

Literal messages let TypeScript check required parameters. This example uses the default `"legacy"` mode.

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: {
    greeting: "Hello, {name}!",
    orderStatus: "Order {id} is {status}",
  },
});

const { t, m } = getI18n(messages, "en");

// ✅ TypeScript knows the exact parameter types
t(m.greeting, { name: "Alice" });
t(m.orderStatus, { id: "123", status: "shipped" });

// @ts-expect-error TypeScript error - missing required parameters
t(m.greeting);

// @ts-expect-error TypeScript error - wrong parameter names
t(m.greeting, { username: "Alice" });
```

## Strict Type Checking

### Message Structure Validation

Ensure all locales have the same message structure:

```typescript
// Define a type for your message structure
type MessageStructure = {
  auth: {
    login: string;
    logout: string;
    errors: {
      invalidCredentials: string;
      networkError: string;
    };
  };
  dashboard: {
    title: string;
    welcome: string;
  };
};

// Use satisfies to ensure each locale matches the structure
const { messages } = defineMessages({
  en: {
    auth: {
      login: "Login",
      logout: "Logout",
      errors: {
        invalidCredentials: "Invalid credentials",
        networkError: "Network error",
      },
    },
    dashboard: {
      title: "Dashboard",
      welcome: "Welcome back!",
    },
  } satisfies MessageStructure,

  ja: {
    auth: {
      login: "ログイン",
      logout: "ログアウト",
      errors: {
        invalidCredentials: "認証情報が無効です",
        networkError: "ネットワークエラー",
      },
    },
    dashboard: {
      title: "ダッシュボード",
      welcome: "おかえりなさい！",
    },
  } satisfies MessageStructure,
});
```

### Custom Type Guards

Create type guards for dynamic message access:

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: {
    errors: {
      notFound: "Not found",
      unauthorized: "Unauthorized",
      serverError: "Server error",
    },
  },
});

// Type guard for error codes
type ErrorCode = "notFound" | "unauthorized" | "serverError";

function isValidErrorCode(code: string): code is ErrorCode {
  return ["notFound", "unauthorized", "serverError"].includes(code);
}

// Usage with type safety
function showError(errorCode: string) {
  const { t, m } = getI18n(messages, "en");

  if (isValidErrorCode(errorCode)) {
    return t(m.errors[errorCode]); // TypeScript knows this is safe
  }

  return t(m.errors.serverError); // Fallback
}
```

## Generic Components

Create type-safe generic components:

```tsx
"use client";

import { defineMessages, type Messages } from "i18n-at";
import { useI18n } from "i18n-at/client";

// Generic component that accepts any message structure
function TranslatedText<T extends Messages>({
  messages,
  messagePath,
  params,
}: {
  messages: T;
  messagePath: (m: T[keyof T]) => string;
  params?: Record<string, string | number>;
}) {
  const { t, m } = useI18n(messages);
  return <span>{t(messagePath(m), params)}</span>;
}

// Usage
const { messages } = defineMessages({
  en: { hello: "Hello, {name}!" },
});

<TranslatedText
  messages={messages}
  messagePath={(m) => m.hello}
  params={{ name: "World" }}
/>;
```

## Type Inference

i18n-at automatically infers types from your message definitions:

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: {
    simple: "Simple message",
    withParam: "Hello, {name}!",
    multipleParams: "{count} items in {category}",
  },
});

// TypeScript infers:
// - m.simple: no parameters needed
// - m.withParam: requires { name: string | number }
// - m.multipleParams: requires { count: string | number, category: string | number }

const { t, m } = getI18n(messages, "en");

// TypeScript enforces correct usage based on inference
t(m.simple); // ✅ No parameters needed
t(m.withParam, { name: "Al" }); // ✅ Correct parameter
t(m.multipleParams, {
  // ✅ All parameters provided
  count: 5,
  category: "Electronics",
});
```

## Advanced Types

### Conditional Types

Use conditional types for flexible message handling:

```typescript
type LocalizedMessage<T> = T extends { $params: infer P }
  ? (params: P) => string
  : () => string;

// This allows for more advanced type manipulations
```

### Utility Types

Use the translator’s own parameter inference to derive the argument type for a key.

```ts
import { getI18n } from "i18n-at";

const { t } = getI18n({ en: { greeting: "Hello, {name}!" } }, "en");
type GreetingParams = Parameters<typeof t<"greeting">>[1];
const params: GreetingParams = { name: "Ada" };
t("greeting", params); // "Hello, Ada!"
```

## Advanced Type Patterns

### Strict Message Types

Create strict message type definitions:

```typescript
type StrictMessages<T extends Messages> = {
  [K in keyof T]: {
    [MK in keyof T[K]]: T[K][MK] extends string
      ? T[K][MK]
      : T[K][MK] extends object
      ? StrictMessages<{ _: T[K][MK] }>["_"]
      : never;
  };
};

// Usage
const messages = defineMessages({
  en: { greeting: "Hello" },
  ja: { greeting: "こんにちは" },
} satisfies StrictMessages<{ en: any; ja: any }>);
```

### Locale-Aware Types

Create types that are aware of available locales:

```typescript
type LocaleMessages<T extends Messages> = {
  [K in keyof T]: {
    locale: K;
    messages: T[K];
  };
}[keyof T];

// Usage
type AvailableLocales = LocaleMessages<typeof messages>;
// { locale: "en"; messages: {...} } | { locale: "ja"; messages: {...} }
```

### Message Path Types

Generate dot-notation paths for messages:

```typescript
type MessagePath<T, P extends string = ""> = T extends object
  ? {
      [K in keyof T]: T[K] extends string
        ? `${P}${K & string}`
        : MessagePath<T[K], `${P}${K & string}.`>;
    }[keyof T]
  : never;

// Usage
type Paths = MessagePath<{ user: { name: string; email: string } }>;
// "user.name" | "user.email"
```

## Type Guards

### isValidLocale

Type guard for checking valid locales:

```typescript
function isValidLocale<T extends Messages>(
  locale: string,
  messages: T
): locale is keyof T & string {
  return Object.hasOwn(messages, locale);
}

// Usage
if (isValidLocale(locale, messages)) {
  // TypeScript knows locale is valid here
  const { t, m } = getI18n(messages, locale);
}
```

### Detecting parameters {#hasparameters}

To check required arguments at compile time, see [Utility Types](#utility-types). At runtime, the selected format determines what a placeholder means. For example, `{name}` is a variable in `"legacy"` and literal text in MF2.

## Configuration Type Utilities

### Extract Types from Configuration

```typescript
const config = defineI18nConfig({
  locales: {
    en: { name: "English" },
    ja: { name: "日本語" },
  },
  defaultLocale: "en",
});

// Extract supported locales
type SupportedLocale = ExtractConfigLocales<typeof config>;
// "en" | "ja"

// Extract default locale
type DefaultLocale = ExtractDefaultLocale<typeof config>;
// "en"

// Extract all locales from raw config
type AllLocales = ExtractLocales<typeof config>;
// "en" | "ja"
```

### Generic Constraints

```typescript
type MessageConstraint = Record<string, Record<string, any>>;
type LocaleConstraint<T extends Messages> = keyof T & string;

function processMessages<T extends MessageConstraint>(messages: T) {
  // Process messages with type safety
}

function validateLocale<T extends Messages>(
  locale: string,
  messages: T
): LocaleConstraint<T> | undefined {
  return Object.hasOwn(messages, locale) ? (locale as LocaleConstraint<T>) : undefined;
}
```

## Best Practices

1. **Use `satisfies` for structure validation** - Ensures all locales have the same shape
2. **Leverage type inference** - Let TypeScript infer types from your definitions
3. **Create type guards for dynamic access** - Safely handle dynamic message keys
4. **Use generic components** - Build reusable, type-safe translation components
5. **Extract configuration types** - Use utility types for locale management
