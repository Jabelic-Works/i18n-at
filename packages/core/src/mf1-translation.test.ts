import { expect, expectTypeOf, it } from "vitest";
import {
  defineI18nConfig,
  defineMessages,
  getI18n,
  type InterpolationFormat,
  type TranslationFormat,
} from "./index";
import { mf1 } from "./mf1";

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
const { t, m } = getI18n(messages, "en", mf1);

it("infers exact parameter names, even for paths, nested branches and explicit generics", () => {
  const config = defineI18nConfig({
    locales: { en: { name: "English" } },
    defaultLocale: "en",
    interpolationFormat: mf1,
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

it("requires a numeric rank for literals, known paths and a catalog spanning locales", () => {
  const place = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}";
  const catalog = {
    en: { race: { place } },
    ja: { race: { place: "第{rank}位" } },
  } as const;
  const race = getI18n<typeof catalog>(catalog, "en", mf1);
  expectTypeOf<Parameters<typeof race.t<"race.place">>[1]>().toEqualTypeOf<{ rank: number }>();
  expect(race.t(race.m.race.place, { rank: 21 })).toBe("21st");
  // @ts-expect-error A literal ordinal needs its rank.
  expect(() => t(place)).toThrow("Missing interpolation parameter: rank");
  // @ts-expect-error The English ordinal requires a number, even though Japanese uses {rank}.
  expect(() => race.t("race.place", { rank: "2" })).toThrow(TypeError);
  const dynamic: string = "race.place";
  expect(() => race.t(dynamic, { rank: "2" })).toThrow(TypeError);
});

it("checks explicit number arguments in literals and multilingual paths", () => {
  const size = "{n, number, integer} {label}";
  const catalog = { en: { size }, ja: { size: "{n}{label}" } } as const;
  const en = getI18n<typeof catalog>(catalog, "en", mf1);
  expectTypeOf<Parameters<typeof en.t<"size">>[1]>().toEqualTypeOf<{
    n: number;
    label: string | number;
  }>();
  expect(en.t(en.m.size, { n: 2.5, label: "kg" })).toBe("2 kg");
  // @ts-expect-error A styled number cannot be a string.
  expect(() => t(size, { n: "2", label: "kg" })).toThrow(TypeError);
  // @ts-expect-error A following placeholder is still required.
  expect(() => t(size, { n: 2 })).toThrow("Missing interpolation parameter: label");
  const dynamic: string = "size";
  expect(() => en.t(dynamic, { n: "2", label: "kg" })).toThrow(TypeError);
});

it("uses one number as a rank and a count in the same message", () => {
  const last = `{n, selectordinal, one {#st} two {#nd} few {#rd} other {#th}} of {n, plural,
    one {# entry}
    other {# entries}
  }`;
  expect(t(last, { n: 21 })).toBe("21st of 21 entries");
});

it("accepts the MF1 formatter while keeping its identifier out of string modes", () => {
  expectTypeOf<InterpolationFormat>().toEqualTypeOf<"legacy" | "intl" | "none" | "double">();
  expectTypeOf(mf1).toExtend<TranslationFormat>();
  expectTypeOf(mf1).not.toExtend<InterpolationFormat>();
  expectTypeOf(mf1.kind).not.toExtend<TranslationFormat>();
  expect(mf1.kind).toBe("mf1");
});

it("leaves default and all four existing modes alone", () => {
  for (const mode of [undefined, "none", "legacy", "intl", "double"] as const) {
    const literal =
      "'' {count, plural, one {# item} other {# items}} {n, selectordinal, other {No. #}}";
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

it("retains the MF1 format when the formatter carries application metadata", () => {
  const config = defineI18nConfig({
    locales: { en: { name: "English" } },
    defaultLocale: "en",
    interpolationFormat: { ...mf1, label: "MF1" },
  });
  expectTypeOf(config.interpolationFormat).toEqualTypeOf<typeof mf1>();
  const translator = getI18n(messages, "en", config.interpolationFormat);
  expect(translator.t("cart.items", { count: 2 })).toBe("2 items");
  // @ts-expect-error Extra properties on the formatter must not disable plural checks.
  expect(() => translator.t("cart.items", { count: "2" })).toThrow(TypeError);
});
