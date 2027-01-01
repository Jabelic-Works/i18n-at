import { renderToStaticMarkup } from "react-dom/server";
import { createComponent, createRoot, flatten } from "solid-js";
import { expect, expectTypeOf, it } from "vitest";
import { createSSRApp } from "vue";
import { I18nClientProvider, useI18n } from "./client-only";
import { defineI18nConfig, defineMessages, getI18n, type I18nConfig } from "./index";
import { createMf2, mf2 } from "./mf2";
import { createI18n as createSolidI18n } from "./solid";
import { createI18n as createVueI18n } from "./vue";

const { messages } = defineMessages({
  en: {
    hello: "Hello {$name}",
    files: `.input {$n :number}
.match $n
one {{One file}}
* {{{$n} files}}`,
  },
  ja: { hello: "{$name}さん", files: "{$n :number} 件" },
});

it("selects MF2 explicitly and leaves the existing string modes unchanged", () => {
  expect(getI18n(messages, "en").t("hello")).toBe("Hello {$name}");
  expect(getI18n(messages, "en", "intl").t("hello", { name: "Ada" })).toBe("Hello Ada");
  const { t, m } = getI18n<typeof messages>(messages, "en", mf2);
  expect(t(m.hello, { name: "Ada" })).toBe("Hello \u2068Ada\u2069");
  expect(t("files", { n: 1 })).toBe("One file");
  expect(t(m.files, { n: 2 })).toBe("2 files");
  // @ts-expect-error The external input is n, without a leading dollar sign.
  expect(() => t("files", { $n: 2 })).toThrow("$n");
});

it("interprets a missing path as MF2 text, including its quoting rules", () => {
  const { t } = getI18n(messages, "en", mf2);
  expect(t("missing.path")).toBe("missing.path");
  expect(t("{$n :percent}", { n: 0.25 })).toBe("25%");
  expect(() => t(".missing")).toThrow();
  expect(t("{{.missing}}")).toBe(".missing");
});

it("preserves options and the formatter kind through configuration", () => {
  const locales = { en: { name: "English" } };
  const format = createMf2({ bidiIsolation: "none" });
  const config = defineI18nConfig({
    locales, defaultLocale: "en", interpolationFormat: format,
  } satisfies I18nConfig<typeof locales, typeof mf2>);
  expectTypeOf(config.interpolationFormat).toEqualTypeOf<typeof mf2>();
  const { t } = getI18n(messages, "en", config.interpolationFormat);
  expect(t("hello", { name: "Ada" })).toBe("Hello Ada");
  const label = ".local $shown = {$name :string}\n{{Hi {$shown}}}";
  expectTypeOf<keyof Parameters<typeof t<typeof label>>[1]>().toEqualTypeOf<"name">();
  expect(t(label, { name: "Ada" })).toBe("Hi Ada");
});

it("preserves MF2 parameters when the locale type is explicit", () => {
  const locales = { en: { name: "English" } };
  const config = defineI18nConfig<typeof locales>({
    locales, defaultLocale: "en", interpolationFormat: mf2,
  });
  expectTypeOf(config.interpolationFormat).toEqualTypeOf<typeof mf2>();
  const catalog = { en: { hello: "Hello {name} {$user}" } } as const;
  const { t } = getI18n(catalog, "en", config.interpolationFormat);
  expectTypeOf<keyof Parameters<typeof t<"hello">>[1]>().toEqualTypeOf<"user">();
  expect(t("hello", { user: "Ada" })).toBe("Hello \u2068name\u2069 \u2068Ada\u2069");
});

it("formats a declared input using only the external parameters inferred for its key", () => {
  const catalog = {
    en: {
      price: `.local $digits = {2}
.input {$n :number minimumFractionDigits=$digits}
{{{$n}}}`,
    },
  } as const;
  const { t } = getI18n(catalog, "en", mf2);
  expectTypeOf<keyof Parameters<typeof t<"price">>[1]>().toEqualTypeOf<"n">();
  expect(t("price", { n: 1 })).toBe("1.00");
});

it("checks the inputs of every possible branch and locale", () => {
  const catalog = {
    en: { label: ".input {$n :number}\n.match $n\none {{One}}\n* {{{$items}}}" },
    ja: { label: "{$total :number} 件" },
  } as const;
  const { t } = getI18n<typeof catalog>(catalog, "en", mf2);
  expectTypeOf<keyof Parameters<typeof t<"label">>[1]>().toEqualTypeOf<"n" | "items" | "total">();
  // @ts-expect-error Runtime evaluation only needs n for this specific variant.
  expect(t("label", { n: 1 })).toBe("One");
});

it("shares the same MF2 inputs and output across React, Vue and Solid", () => {
  const options = { messages, locale: "en", interpolationFormat: mf2 } as const;
  const expected = getI18n(messages, "en", mf2).t("files", { n: 2 });

  function Files() {
    const { t } = useI18n<typeof messages>(messages, mf2);
    expectTypeOf<keyof Parameters<typeof t<"files">>[1]>().toEqualTypeOf<"n">();
    return t("files", { n: 2 });
  }
  const html = renderToStaticMarkup(
    <I18nClientProvider locale="en"><Files /></I18nClientProvider>,
  );
  expect(html).toBe(expected);

  const vue = createVueI18n(options);
  const { t, locale } = createSSRApp({}).use(vue).runWithContext(vue.useI18n);
  expectTypeOf<keyof Parameters<typeof t<"files">>[1]>().toEqualTypeOf<"n">();
  expect(t("files", { n: 2 })).toBe(expected);
  locale.value = "ja";
  expect(t("files", { n: 2 })).toBe("2 件");

  const solid = createSolidI18n(options);
  createRoot((dispose) => {
    try {
      const label = createComponent(solid.I18nProvider, {
        get children() {
          const { t } = solid.useI18n();
          expectTypeOf<keyof Parameters<typeof t<"files">>[1]>().toEqualTypeOf<"n">();
          return t("files", { n: 2 });
        },
      });
      expect(flatten(label)).toBe(expected);
    } finally {
      dispose();
    }
  });
});
