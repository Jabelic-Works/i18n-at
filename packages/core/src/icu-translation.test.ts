import { expect, expectTypeOf, it } from "vitest";
import { defineI18nConfig, defineMessages, getI18n } from "./index";
import { icu } from "./icu";

const items = "{count, plural, =0 {No items} one {# item} other {# items}}";
const { messages } = defineMessages({
  en: {
    cart: { items },
    invite:
      "{to, select, me {Mine} other {{name} has {count, plural, one {# file} other {# files}}}}",
  },
  ru: {
    cart: { items: "{count, plural, one {# файл} few {# файла} many {# файлов} other {# файла}}" },
  },
});
const { t, m } = getI18n(messages, "en", icu);

it("infers exact parameter names, even for paths, nested branches and explicit generics", () => {
  const config = defineI18nConfig({
    locales: { en: { name: "English" } },
    defaultLocale: "en",
    interpolationFormat: icu,
  });
  const explicit = getI18n<typeof messages, "en">(messages, "en", config.interpolationFormat);
  expectTypeOf<Parameters<typeof explicit.t<"invite">>[1]>().toEqualTypeOf<{
    to: string;
    name: string | number;
    count: number;
  }>();
  // @ts-expect-error Missing plural argument.
  expect(() => t(m.cart.items)).toThrow("Missing interpolation parameter: count");
  // @ts-expect-error Not a number.
  expect(() => t("cart.items", { count: "3" })).toThrow(TypeError);
  // @ts-expect-error The nested argument is misspelled.
  expect(() => t("invite", { to: "other", name: "Ada", cout: 1 })).toThrow("count");
});

it("leaves default and all four existing modes alone", () => {
  for (const mode of [undefined, "none", "legacy", "intl", "double"] as const) {
    const literal = "'' {count, plural, one {# item} other {# items}}";
    expect(getI18n(messages, "en", mode).t(literal)).toBe(literal);
  }
});

it("ignores quoted placeholders but retains real keys after long text and nested choices", () => {
  const line =
    "A long line of ordinary text without an argument or quote to skip during inference. ";
  const paragraph = `${line}${line}${line}${line}${line}${line}` as const;
  const long =
    `${paragraph}${paragraph}${paragraph}{ n , plural , other {'#{hidden}' #}} {end}` as const;
  expectTypeOf<Parameters<typeof t<typeof long>>[1]>().toEqualTypeOf<{
    n: number;
    end: string | number;
  }>();
  expect(t(long, { n: 2, end: "!" })).toMatch(/#\{hidden\} 2 !$/);
  expect(t("Don''t '{quote}' {name}", { name: "Sam" })).toBe("Don't {quote} Sam");
  const dynamic: string = "cart.items";
  expect(() => t(dynamic)).toThrow("Missing interpolation parameter: count");
});

it("requires compatible types when an argument is reused", () => {
  const plural = "{n} {n, plural, one {file} other {files}}";
  const select = "{role} {role, select, admin {access} other {view}}";
  const conflict = "{x, select, other {item}} {x, plural, other {#}}";
  expect(t(plural, { n: 2 })).toBe("2 files");
  expect(t(select, { role: "admin" })).toBe("admin access");
  expectTypeOf<Parameters<typeof t<typeof plural>>[1]>().toEqualTypeOf<{ n: number }>();
  expectTypeOf<Parameters<typeof t<typeof select>>[1]>().toEqualTypeOf<{ role: string }>();
  expectTypeOf<Parameters<typeof t<typeof conflict>>[1]>().toEqualTypeOf<{ x: never }>();
  // @ts-expect-error A number cannot satisfy the select, even when a plural uses the same key.
  expect(() => t(conflict, { x: 1 })).toThrow("Expected string for select: x");
  // @ts-expect-error A string cannot satisfy the plural.
  expect(() => t(conflict, { x: "one" })).toThrow("Expected number for plural: x");
});

it("retains the ICU format when the formatter carries application metadata", () => {
  const config = defineI18nConfig({
    locales: { en: { name: "English" } },
    defaultLocale: "en",
    interpolationFormat: { ...icu, label: "ICU" },
  });
  expectTypeOf(config.interpolationFormat).toEqualTypeOf<typeof icu>();
  const translator = getI18n(messages, "en", config.interpolationFormat);
  expect(translator.t("cart.items", { count: 2 })).toBe("2 items");
  // @ts-expect-error Extra properties on the formatter must not disable plural checks.
  expect(() => translator.t("cart.items", { count: "2" })).toThrow(TypeError);
});
