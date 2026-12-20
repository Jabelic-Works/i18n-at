import { describe, expect, expectTypeOf, it } from "vitest";
import { defineMessages, getI18n } from "./index";

const { messages } = defineMessages({
  en: { home: { welcome: "Hello, {name}!" } },
  ja: { home: { welcome: "{name}さん、こんにちは！" } },
});

describe("getI18n", () => {
  it("keeps each locale independent and accepts both paths and message values", () => {
    const en = getI18n(messages, "en");
    const ja = getI18n(messages, "ja");

    expect(en.m).toBe(messages.en);
    expect(ja.m).toBe(messages.ja);
    expect(en.t("home.welcome", { name: "Ada" })).toBe("Hello, Ada!");
    expect(ja.t(ja.m.home.welcome, { name: "Ada" })).toBe("Adaさん、こんにちは！");
    expect(en.t("home.missing")).toBe("home.missing");
  });

  it("applies the selected interpolation format", () => {
    const { t } = getI18n({ en: { items: "{{count}} items" } }, "en", "double");
    expect(t("items", { count: 2 })).toBe("2 items");
    expect(getI18n(messages, "en", "none").t("home.welcome", { name: "Ada" })).toBe(
      "Hello, {name}!",
    );
  });

  it("infers the selected message tree and checks locale keys", () => {
    const catalog = { en: { title: "Title" }, ja: { label: "ラベル" } };
    expectTypeOf(getI18n(catalog, "ja").m).toEqualTypeOf(catalog.ja);
    // @ts-expect-error Only locales defined in messages are valid.
    getI18n(messages, "fr");
  });
});
