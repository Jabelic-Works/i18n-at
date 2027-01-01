import { mf1 } from "./mf1";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  defineMessages,
  getI18n,
  I18nClientProvider,
  type Messages,
  useI18n,
  useLocale,
} from "./client-only";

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

function ExplicitGreeting() {
  const { t } = useI18n<typeof messages>(messages, "intl");
  return <span>{t("{$name} {literal}", { name: "Ada" })}</span>;
}

it("preserves intl interpolation when the message type is explicit", () => {
  expect(
    renderToStaticMarkup(
      <I18nClientProvider locale="en">
        <ExplicitGreeting />
      </I18nClientProvider>,
    ),
  ).toBe("<span>Ada {literal}</span>");
});

it("keeps the intl parameter name when an explicit catalog uses a string mode union", () => {
  const catalog = { en: { hello: "Hello {$name}" } } as const;
  function Greeting({ mode }: { mode: "intl" | "none" }) {
    const { t } = useI18n<typeof catalog>(catalog, mode);
    return <span>{t("hello", { name: "Ada" })}</span>;
  }
  expect(
    renderToStaticMarkup(
      <I18nClientProvider locale="en">
        <Greeting mode="intl" />
        <Greeting mode="none" />
      </I18nClientProvider>,
    ),
  ).toBe("<span>Hello Ada</span><span>Hello {$name}</span>");
});

const { messages: greetings } = defineMessages({
  en: { greeting: "Welcome" },
  ja: { greeting: "Hi {name}" },
});

function OptionalFormat({ format }: { format?: "none" }) {
  const { t, m } = useI18n(greetings, format);
  // @ts-expect-error The provider may select Japanese and the format may default to legacy.
  return <span>{t(m.greeting)}</span>;
}

it("checks the default format across locales when the hook receives an optional format", () => {
  expect(() =>
    renderToStaticMarkup(
      <I18nClientProvider locale="ja">
        <OptionalFormat />
      </I18nClientProvider>,
    ),
  ).toThrow("Missing interpolation parameter: name");
  expect(
    renderToStaticMarkup(
      <I18nClientProvider locale="ja">
        <OptionalFormat format="none" />
      </I18nClientProvider>,
    ),
  ).toBe("<span>Hi {name}</span>");
});

function TranslatedText<T extends Messages>({
  catalog,
  path,
  params,
}: {
  catalog: T;
  path: (m: T[keyof T]) => string;
  params?: Record<string, string | number>;
}) {
  const { t, m } = useI18n(catalog, "intl");
  return <span>{t(path(m), params)}</span>;
}

it("allows generic components to forward a dynamic path and optional params", () => {
  expect(
    renderToStaticMarkup(
      <I18nClientProvider locale="en">
        <TranslatedText catalog={messages} path={(m) => m.welcome} params={{ name: "Ada" }} />
      </I18nClientProvider>,
    ),
  ).toBe("<span>Hello, Ada!</span>");
});

it("renders nested MF1 expressions like the server for the provider locale", () => {
  const pattern = "{kind, select, cart {{n, plural, few {# товара} other {# товаров}}} other {—}}";
  const catalog = { en: { items: pattern }, ru: { items: pattern } } as const;
  const params = { kind: "cart", n: 2 };
  function Items() {
    const { t, m } = useI18n<typeof catalog>(catalog, mf1);
    return <span>{t(m.items, params)}</span>;
  }
  const server = getI18n(catalog, "ru", mf1).t("items", params);
  expect(server).toBe("2 товара");
  const html = renderToStaticMarkup(
    <I18nClientProvider locale="ru">
      <Items />
    </I18nClientProvider>,
  );
  expect(html).toBe(`<span>${server}</span>`);
});

it("renders the same ordinal as the server using the React provider locale", () => {
  const place = "{rank, selectordinal, two {#nd} other {#}}";
  const catalog = { en: { place }, ja: { place } } as const;
  function Place() {
    const { t } = useI18n(catalog, mf1);
    return <span>{t("place", { rank: 2 })}</span>;
  }
  for (const locale of ["en", "ja"] as const) {
    const server = getI18n(catalog, locale, mf1).t("place", { rank: 2 });
    expect(server).toBe(locale === "en" ? "2nd" : "2");
    const html = renderToStaticMarkup(
      <I18nClientProvider locale={locale}>
        <Place />
      </I18nClientProvider>,
    );
    expect(html).toBe(`<span>${server}</span>`);
  }
});
