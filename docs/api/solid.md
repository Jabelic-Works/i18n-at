# Solid

Use `i18n-at/solid` with Solid 1.9 or 2. Each provider owns its locale.

## createI18n

`createI18n({ messages, locale, interpolationFormat? })` returns `{ I18nProvider, useI18n }`. Choose a default `locale` from the keys of `messages`. The default format is `"legacy"`. You can also pass a [string mode or imported formatter](./types#translationformat) as `interpolationFormat`.

## I18nProvider

Set `initialLocale` to override the default for one provider. This example starts in Japanese. A second provider without `initialLocale` would start in English.

```tsx
import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/solid";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "{name}さん、こんにちは！" },
});

const { I18nProvider, useI18n } = createI18n({ messages, locale: "en" });

function Greeting() {
  const { locale, setLocale, m, t } = useI18n();
  return (
    <div>
      <p>{t(m().greeting, { name: "Ada" })}</p>
      <button onClick={() => setLocale(locale() === "en" ? "ja" : "en")}>
        {locale() === "en" ? "日本語" : "English"}
      </button>
    </div>
  );
}

export function App() {
  return (
    <I18nProvider initialLocale="ja">
      <Greeting />
    </I18nProvider>
  );
}
```

## useI18n

Call `useI18n()` inside the matching `I18nProvider`. It throws outside that provider. Read `locale()` and `m()` inside JSX so Solid can track language changes.

| Property | Usage |
| --- | --- |
| `locale()` | Read the current locale. |
| `setLocale(next)` | Switch to a locale defined in `messages`. |
| `m()` | Read the current message tree. |
| `t` | Translate a message or path, for example `t("greeting", { name: "Ada" })`. |

See the [Vite + Solid example](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/vite-solid/README.md) for asynchronous content.
