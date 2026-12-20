import { expect, expectTypeOf, it } from "vitest";
import { defineI18nConfig, defineMessages, getI18n } from "./index";

const { messages } = defineMessages({
  en: { dashboard: { title: "Dashboard", welcome: "Welcome, {name}!" } },
  ja: { dashboard: { title: "ダッシュボード", welcome: "{name}さん、ようこそ！" } },
});

it("requires the keys of the selected message, including dotted paths", () => {
  const { t, m } = getI18n(messages, "en");
  expect(t(m.dashboard.title)).toBe("Dashboard");
  expect(t(m.dashboard.welcome, { name: "Ada" })).toBe("Welcome, Ada!");
  // @ts-expect-error The message requires an argument with name.
  expect(() => t(m.dashboard.welcome)).toThrow("Missing interpolation parameter: name");
  // @ts-expect-error A typo must not satisfy the required name.
  expect(() => t(m.dashboard.welcome, { user: "Ada" })).toThrow("name");
  // @ts-expect-error A literal path resolves to the same message.
  expect(() => t("dashboard.welcome")).toThrow("name");
  // @ts-expect-error The second argument cannot be undefined.
  expect(() => t(m.dashboard.welcome, undefined)).toThrow("name");
  // @ts-expect-error A parameter value must be a string or number.
  expect(() => t(m.dashboard.welcome, { name: false })).toThrow(
    "Invalid interpolation parameter: name",
  );
});

it("requires all distinct placeholders and preserves zero", () => {
  const { t, m } = getI18n({ en: { summary: "{name}: {count} ({count})" } }, "en");
  expect(t(m.summary, { name: "Items", count: 0 })).toBe("Items: 0 (0)");
  // @ts-expect-error count is missing.
  expect(() => t(m.summary, { name: "Items" })).toThrow("Missing interpolation parameter: count");
});

it("matches the chosen format and allows literal text when interpolation is off", () => {
  const { t } = getI18n(messages, "ja", "intl");
  expect(t("Hello, {$name}", { name: "Ada" })).toBe("Hello, Ada");
  // @ts-expect-error intl uses the name without the dollar sign.
  expect(() => t("Hello, {$name}")).toThrow("name");
  const double = getI18n(messages, "en", "double");
  // @ts-expect-error double requires count.
  expect(() => double.t("{{count}} items")).toThrow("count");

  const config = defineI18nConfig({
    locales: { en: { name: "English" } },
    defaultLocale: "en",
    interpolationFormat: "none",
  });
  expectTypeOf(config.interpolationFormat).toEqualTypeOf<"none">();
  const literal = getI18n(messages, "en", config.interpolationFormat);
  expect(literal.t(literal.m.dashboard.welcome)).toBe("Welcome, {name}!");
});

it("validates dynamic paths at runtime", () => {
  const { t } = getI18n(messages, "ja");
  const path: string = "dashboard.welcome";
  expect(() => t(path)).toThrow("Missing interpolation parameter: name");
  expect(t(path, { name: "Ada" })).toBe("Adaさん、ようこそ！");
});

it("finds required parameters inside literal braces for values and dotted paths", () => {
  const { t, m } = getI18n(
    {
      en: { json: { user: '{"user":"{name}"}', mixed: '{"user":"{name}"} ({count})' } },
    },
    "en",
  );

  type Params = Parameters<typeof t<"json.mixed">>[1];
  expectTypeOf<keyof Params>().toEqualTypeOf<"name" | "count">();
  expect(t(m.json.user, { name: "Ada" })).toBe('{"user":"Ada"}');
  expect(t("json.mixed", { name: "Ada", count: 2 })).toBe('{"user":"Ada"} (2)');
  // @ts-expect-error The outer braces must not hide name.
  expect(() => t(m.json.user)).toThrow("Missing interpolation parameter: name");
  // @ts-expect-error A dotted path must require name too.
  expect(() => t("json.user")).toThrow("Missing interpolation parameter: name");
  // @ts-expect-error A later placeholder must not mask the nested one.
  expect(() => t("json.mixed", { count: 2 })).toThrow("Missing interpolation parameter: name");
});

it("respects the active delimiter when retrying an invalid match", () => {
  const { t } = getI18n(messages, "en");
  expect(t("{{name}} {$name}")).toBe("{{name}} {$name}");
  const intl = getI18n(messages, "en", "intl");
  // @ts-expect-error The inner intl placeholder requires name.
  expect(() => intl.t("{$outer: {$name}}")).toThrow("name");
  const double = getI18n(messages, "en", "double");
  // @ts-expect-error The valid double opening overlaps the rejected opening.
  expect(() => double.t("{{{name}}}")).toThrow("name");
  expect(double.t("{{{name}}}", { name: "Ada" })).toBe("{Ada}");
});

it("leaves escaped intl openings alone and still finds real parameters", () => {
  const { t, m } = getI18n(
    {
      en: {
        help: "Use {{$variable}} for interpolation",
        mixed: "{{$example}}: {$name} ({{{$name}}})",
      },
    },
    "en",
    "intl",
  );
  expect(t(m.help)).toBe("Use {{$variable}} for interpolation");
  expect(t("mixed", { name: "Ada" })).toBe("{{$example}}: Ada ({{{$name}}})");
  // @ts-expect-error Only the unescaped name is required.
  expect(() => t("mixed")).toThrow("Missing interpolation parameter: name");
  expect(t("{$} {{$outer: {$name}}}", { name: "Ada" })).toBe("{$} {{$outer: Ada}}");
});

it("excludes ECMAScript whitespace from placeholder names in every format", () => {
  const legacy = getI18n(messages, "en");
  const intl = getI18n(messages, "en", "intl");
  const double = getI18n(messages, "en", "double");
  const spaces = [
    "\t",
    "\n",
    "\v",
    "\f",
    "\r",
    " ",
    "\u00a0",
    "\u1680",
    "\u2000",
    "\u2001",
    "\u2002",
    "\u2003",
    "\u2004",
    "\u2005",
    "\u2006",
    "\u2007",
    "\u2008",
    "\u2009",
    "\u200a",
    "\u2028",
    "\u2029",
    "\u202f",
    "\u205f",
    "\u3000",
    "\ufeff",
  ] as const;
  for (const space of spaces) {
    const single = `{full${space}name}` as const;
    const dollar = `{$full${space}name}` as const;
    const doubled = `{{full${space}name}}` as const;
    expect(legacy.t(single)).toBe(single);
    expect(intl.t(dollar)).toBe(dollar);
    expect(double.t(doubled)).toBe(doubled);
  }
  expect(intl.t("{$a\u00a0b} {$name}", { name: "Ada" })).toBe("{$a\u00a0b} Ada");
  expect(legacy.t("{a\u200bb}", { "a\u200bb": "zero width space" })).toBe("zero width space");
});

it("keeps the first and last names across 100 repeated placeholders", () => {
  const five = "Hello {name}! Hello {name}! Hello {name}! Hello {name}! Hello {name}! ";
  const ten = `${five}${five}` as const;
  const fifty = `${ten}${ten}${ten}${ten}${ten}` as const;
  const { t } = getI18n({ en: { long: `{start}${fifty}${fifty}{end}` } }, "en");
  expect(t("long", { start: "[", name: "Ada", end: "]" })).toBe(`[${"Hello Ada! ".repeat(100)}]`);
  // @ts-expect-error The last parameter is still required.
  expect(() => t("long", { start: "[", name: "Ada" })).toThrow(
    "Missing interpolation parameter: end",
  );
});
