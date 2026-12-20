import { expect, it, vi } from "vitest";
import { cached } from "./icu-cache";
import { icu } from "./icu";

const items = "{count, plural, =0 {No items} one {# item} other {# items}}";
const files = "{count, plural, one {# файл} few {# файла} many {# файлов} other {# файла}}";
const invite =
  "{to, select, me {Mine} other {{name} has {count, plural, one {# file} other {# files}}}}";
const t = (pattern: string, params?: Record<string, string | number>) =>
  icu.format(pattern, "en", params);
const ru = (pattern: string, params: Record<string, string | number>) =>
  icu.format(pattern, "ru", params);

it("uses the active locale for cardinal categories and number formatting", () => {
  expect([0, 1, 2].map((count) => t(items, { count }))).toEqual(["No items", "1 item", "2 items"]);
  expect([1, 2, 5, 21, 1.5].map((count) => ru(files, { count }))).toEqual([
    "1 файл",
    "2 файла",
    "5 файлов",
    "21 файл",
    "1,5 файла",
  ]);
  const grouped = new Intl.NumberFormat("ru").format(12345);
  expect(ru(files, { count: 12345 })).toBe(`${grouped} файлов`);
  expect(ru("{n}", { n: 1.5 })).toBe("1,5");
  const same = "{n, plural, one {one} few {few} other {other}}";
  expect(t(same, { n: 2 })).toBe("other");
  expect(ru(same, { n: 2 })).toBe("few");
});

it("matches the original number exactly before subtracting the offset for categories and #", () => {
  const guests = "{n,plural, offset:1 one {one more} other {# others} =2 {exact #}}";
  expect(t(guests, { n: 2 })).toBe("exact 1");
  expect(t(guests, { n: 0 })).toBe("one more");
  expect(t(guests, { n: 4 })).toBe("3 others");
  expect(t("{n,plural, =1.5 {exact} other {#}}", { n: 1.5 })).toBe("exact");
});

it("selects named branches, falls back to other, and scopes # to the immediate plural", () => {
  expect(t(invite, { to: "me", name: "Ada", count: 1 })).toBe("Mine");
  expect(t(invite, { to: "constructor", name: "Ada", count: 2 })).toBe("Ada has 2 files");
  const nested = "{a, plural, other {# {s, select, other {#}} {b, plural, other {#}} #}}";
  expect(t(nested, { a: 2, b: 3, s: "x" })).toBe("2 # 3 2");
});

it("quotes only syntax characters and never interprets values as patterns", () => {
  expect(t("Don't '' '{name}' '{it''s}' { who }", { who: "{other}" })).toBe(
    "Don't ' {name} {it's} {other}",
  );
  expect(t("a''b #")).toBe("a'b #");
  expect(t("'{unclosed")).toBe("{unclosed");
  expect(t("{ n , plural , other {'#' # '' '{who}'}}", { n: 12 })).toBe("# 12 ' {who}");
  expect(t("{n, plural, other {a '#' and '#{x}'}}", { n: 1 })).toBe("a # and #{x}");
});

it.each([
  "{}",
  "unclosed {name",
  "stray }",
  "{n, plural, one {x}}",
  "{s, select, yes {x}}",
  "{n,plural, other {a} other {b}}",
  "{n,plural, =0 {a} =0.0 {b} other {c}}",
  "{n,plural, offset:-1 other {#}}",
  "{n,plural, offset:1one {x} other {y}}",
  "{n,plural, offset:2 offset:1 other {#}}",
  "{n,plural, wrong {x} other {y}}",
  "{n,plural, =x {x} other {y}}",
  "{n,plural, other {#}",
  "{s, select, yes {OK} other {{n, number}}}",
  "{n, selectordinal, other {#}}",
  "{d, date}",
  "{t, time}",
  "{n,choice,0#none}",
])("rejects malformed or unsupported patterns including unused branches (%s)", (pattern) => {
  expect(() => t(pattern, { s: "yes", n: 2 })).toThrow(SyntaxError);
});

it("checks only selected arguments at runtime and rejects inherited or invalid values", () => {
  expect(t(invite, { to: "me" })).toBe("Mine");
  expect(() => t(invite, { to: "other" })).toThrow("Missing interpolation parameter: name");
  expect(() => t(invite, { to: 3 })).toThrow(TypeError);
  for (const count of ["1", NaN, Infinity]) expect(() => t(items, { count })).toThrow(/count/);
  expect(() => t("{constructor}", {})).toThrow("Missing interpolation parameter: constructor");
});

it("rejects excessive nesting before evaluating the pattern", () => {
  const pattern = "{n,plural,other {".repeat(65) + "#" + "}}".repeat(65);
  expect(() => t(pattern, { n: 2 })).toThrow(SyntaxError);
});

it("evicts only the least recently used entry after a successful miss", () => {
  const get = cached(2, (key) => {
    if (key === "invalid") throw new SyntaxError();
    return { key };
  });
  const a = get("a");
  const b = get("b");
  expect(() => get("invalid")).toThrow(SyntaxError);
  expect(get("b")).toBe(b);
  expect(get("a")).toBe(a);
  const c = get("c");
  expect(get("a")).toBe(a);
  expect(get("c")).toBe(c);
  expect(get("b")).not.toBe(b);
});

it("skips plain text without losing ICU escapes or syntax errors", () => {
  const rules = vi.spyOn(Intl, "PluralRules");
  try {
    expect(icu.format("Don't forget #1", "fr-CA")).toBe("Don't forget #1");
    expect(rules).not.toHaveBeenCalled();
  } finally {
    rules.mockRestore();
  }
  expect(t("It''s a test")).toBe("It's a test");
  expect(() => t("stray }")).toThrow(SyntaxError);
});
