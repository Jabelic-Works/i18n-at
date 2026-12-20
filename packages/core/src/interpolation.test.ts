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
