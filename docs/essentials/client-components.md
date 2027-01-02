# Client Components

## Basic Usage

Place [`I18nClientProvider`](/api/client-functions#i18nclientprovider) above the interactive component. In a Next.js app, set the provider’s locale in the layout. The component can then call `useI18n` at the top level and use `t` inside event handlers.

```tsx
"use client";

import { useI18n } from "i18n-at/client";

const messages = {
  en: { label: "Save", feedback: "Saved" },
  ja: { label: "保存", feedback: "保存しました" },
} as const;

export function SaveButton() {
  const { t, m } = useI18n(messages);
  return <button onClick={() => alert(t(m.feedback))}>{t(m.label)}</button>;
}
```

## Getting Current Locale

[`useLocale`](/api/client-functions#uselocale) reads the same provider as `useI18n`. Changing the provider’s `locale` prop updates both the selected message and the value displayed inside it.

```tsx
"use client";

import { useI18n, useLocale } from "i18n-at/client";

const messages = {
  en: { currentLocale: "Current locale: {locale}" },
  ja: { currentLocale: "現在の言語は {locale} です" },
} as const;

export function LocaleDisplay() {
  const locale = useLocale();
  const { t, m } = useI18n(messages);
  return <p>{t(m.currentLocale, { locale })}</p>;
}
```

## Performance Considerations

### Message Splitting

Import just the messages for the feature. Put `"use client"` at the top of the component file so server code can also import the separate message module.

```ts
// features/auth/messages.ts
import { defineMessages } from "i18n-at";

export const { messages: authMessages } = defineMessages({
  en: { login: "Login", logout: "Logout" },
  ja: { login: "ログイン", logout: "ログアウト" },
});
```

```tsx
// features/auth/LoginButton.tsx
"use client";

import { useI18n } from "i18n-at/client";
import { authMessages } from "./messages";

export default function LoginButton() {
  const { t, m } = useI18n(authMessages);
  return <button>{t(m.login)}</button>;
}
```
