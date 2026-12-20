import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { defineMessages, I18nClientProvider, useI18n, useLocale } from "./client-only";

const { messages } = defineMessages({
  en: { welcome: "Hello, {$name}!" },
  ja: { welcome: "{$name}さん、こんにちは！" },
});

function Greeting() {
  const { t, m } = useI18n(messages, "intl");
  return <span lang={useLocale()}>{t(m.welcome, { name: "Ada" })}</span>;
}

it("uses the provider locale and passes the format to the translator", () => {
  const html = renderToStaticMarkup(
    <I18nClientProvider locale="ja">
      <Greeting />
    </I18nClientProvider>,
  );
  expect(html).toBe('<span lang="ja">Adaさん、こんにちは！</span>');
});

it("requires a locale provider for React hooks", () => {
  expect(() => renderToStaticMarkup(<Greeting />)).toThrow(
    "useLocale must be used inside I18nClientProvider",
  );
});

function MissingName() {
  const { t, m } = useI18n(messages, "intl");
  // @ts-expect-error Every translation requires name.
  return <span>{t(m.welcome)}</span>;
}

it("requires the hook's interpolation parameters across locales", () => {
  expect(() =>
    renderToStaticMarkup(
      <I18nClientProvider locale="en">
        <MissingName />
      </I18nClientProvider>,
    ),
  ).toThrow("Missing interpolation parameter: name");
});
