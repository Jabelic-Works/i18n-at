import { mf1 } from "./mf1";
import { createComponent, createRoot, flatten } from "solid-js";
import { expect, expectTypeOf, it } from "vitest";
import { defineMessages } from "./define-messages";
import { createI18n } from "./solid";

const { messages } = defineMessages({
  en: { home: { title: "Home", welcome: "Hello, {name}!" } },
  ja: { home: { title: "ホーム", welcome: "{name}さん、ようこそ！" } },
});
const { I18nProvider, useI18n } = createI18n({ messages, locale: "en" });

function render(child: () => string, Provider = I18nProvider, initialLocale?: "en" | "ja") {
  return createRoot((dispose) => {
    try {
      return flatten(
        createComponent(Provider, {
          initialLocale,
          get children() {
            return child();
          },
        }),
      );
    } finally {
      dispose();
    }
  });
}

function greeting() {
  const { m, t } = useI18n();
  return t(m().home.welcome, { name: "Ada" });
}

it("keeps provider locales independent during server rendering", () => {
  expect(render(greeting, I18nProvider, "ja")).toBe("Adaさん、ようこそ！");
  expect(render(greeting)).toBe("Hello, Ada!");
});

it("keeps formats local to the matching provider", () => {
  const intl = createI18n({
    messages: { en: { label: "Total: {$count} {currency}" } },
    locale: "en",
    interpolationFormat: "intl",
  });
  const result = render(() => {
    const child = createComponent(intl.I18nProvider, {
      get children() {
        const { t, m } = intl.useI18n();
        return t(m().label, { count: 3 });
      },
    });
    return String(flatten(child));
  });
  expect(result).toBe("Total: 3 {currency}");
});

it("requires the matching provider", () => {
  const other = createI18n({ messages, locale: "ja" });
  expect(() => render(() => other.useI18n().locale())).toThrow("I18nProvider");
});

function setupWithOptionalFormat(format?: "none") {
  return createI18n({ messages, locale: "en", interpolationFormat: format });
}

it("requires legacy parameters when a forwarded format can be undefined", () => {
  const provider = setupWithOptionalFormat();
  const result = render(() => {
    const { t } = provider.useI18n();
    // @ts-expect-error The format can default to legacy.
    expect(() => t("home.welcome")).toThrow("Missing interpolation parameter: name");
    return t("home.welcome", { name: "Ada" });
  }, provider.I18nProvider);
  expect(result).toBe("Hello, Ada!");
});

it("allows literal placeholders when interpolation is always disabled", () => {
  const provider = createI18n({ messages, locale: "en", interpolationFormat: "none" });
  const result = render(() => provider.useI18n().t("home.welcome"), provider.I18nProvider);
  expect(result).toBe("Hello, {name}!");
});

it("retains locale and interpolation types and reports missing values at runtime", () => {
  render(() => {
    const { t, m, setLocale } = useI18n();
    const welcome = m().home.welcome;
    expectTypeOf<Parameters<typeof setLocale>[0]>().toEqualTypeOf<"en" | "ja">();
    expectTypeOf<Parameters<typeof t<typeof welcome>>[1]>().toEqualTypeOf<{
      name: string | number;
    }>();
    expect(t(m().home.title)).toBe("Home");
    // @ts-expect-error A literal message requires name.
    expect(() => t(welcome)).toThrow("Missing interpolation parameter: name");
    // @ts-expect-error A path requires the same parameter.
    expect(() => t("home.welcome", { other: "Ada" })).toThrow(
      "Missing interpolation parameter: name",
    );
    return "";
  });
  // @ts-expect-error Only locales present in the catalog can be selected.
  createI18n({ messages, locale: "fr" });
});

it("uses the Solid provider locale for MF1 messages", () => {
  const items = "{n, plural, one {one} other {many}}";
  const place = "{rank, selectordinal, two {#nd} other {#}}";
  const solid = createI18n({
    messages: { en: { items, place }, ja: { items, place } },
    locale: "en",
    interpolationFormat: mf1,
  });
  const label = () => {
    const { t, m } = solid.useI18n();
    return t(m().items, { n: 1 });
  };
  expect(render(label, solid.I18nProvider)).toBe("one");
  expect(render(label, solid.I18nProvider, "ja")).toBe("many");
  const ranking = () => solid.useI18n().t("place", { rank: 2 });
  expect(render(ranking, solid.I18nProvider)).toBe("2nd");
  expect(render(ranking, solid.I18nProvider, "ja")).toBe("2");
});
