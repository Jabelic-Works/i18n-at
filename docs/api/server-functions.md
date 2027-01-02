# Server Functions

`i18n-at/server` exports the same [functions](./core-functions) and [types](./types) as `i18n-at`. Each call selects its own locale, so concurrent requests can use different languages.

## getI18n

### Syntax

`getI18n(messages, locale, interpolationFormat?)`

### Parameters

- `messages` is a catalog keyed by locale.
- `locale` must be a key of that catalog. Check values from URLs or headers before passing them in.
- `interpolationFormat` defaults to `"legacy"` (`{name}`). You can pass a [string mode or imported formatter](./types#translationformat).

### Returns

`m` is the selected locale’s message tree. `t` is a [translation function](./types#translatefn) that accepts a path or message text. See [path lookup](./core-functions#geti18n) for missing keys.

### Example

In the Next.js App Router, [await `params`](https://nextjs.org/docs/app/api-reference/file-conventions/page#params-optional) and narrow `locale` to `"en" | "ja"`. This example uses `"intl"` for the `{$name}` placeholder.

```tsx
// app/[locale]/page.tsx
import { notFound } from "next/navigation";
import { defineMessages, getI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { greeting: "Hello, {$name}!" },
  ja: { greeting: "{$name}さん、こんにちは！" },
});

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "en" && locale !== "ja") notFound();

  const { t, m } = getI18n(messages, locale, "intl");
  return <h1>{t(m.greeting, { name: "Ada" })}</h1>;
}
```
