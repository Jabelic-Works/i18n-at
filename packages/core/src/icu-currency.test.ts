import { describe, expect, expectTypeOf, it } from "vitest";
import { icu } from "./icu";
import { getI18n } from "./index";

describe("explicit currency", () => {
  const usd = "{price, number, ::currency/USD}";
  const jpy = "{price, number, ::currency/JPY}";

  it("switches currencies without sharing their fraction digits", () => {
    expect(icu.format(usd, "en-US", { price: 1234 })).toBe("$1,234.00");
    expect(icu.format(jpy, "en-US", { price: 1234 })).toBe("¥1,234");
    expect(icu.format(usd, "en-US", { price: -1.5 })).toBe("-$1.50");
  });

  it("uses the locale for display and the message for the currency", () => {
    const messages = { en: { price: usd }, de: { price: usd } };
    for (const locale of ["en", "de"] as const) {
      const { t, m } = getI18n(messages, locale, icu);
      const dollars = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" });
      expect(t(m.price, { price: 1234.5 })).toBe(dollars.format(1234.5));
    }
  });

  it("accepts whitespace after :: and normalizes the three-letter code", () => {
    expect(icu.format("{n, number, :: currency/usd }", "en", { n: 2 })).toBe("$2.00");
  });

  it("keeps the currency and a following placeholder distinct in a nested message", () => {
    const label = "{sale, select, yes {{price, number, ::currency/USD}{unit}} other {Unavailable}}";
    const { t } = getI18n({ en: { label } }, "en", icu);
    expectTypeOf<Parameters<typeof t<"label">>[1]>().toEqualTypeOf<{
      sale: string;
      price: number;
      unit: string | number;
    }>();
    expect(t("label", { sale: "yes", price: 3, unit: "/kg" })).toBe("$3.00/kg");
    expect(icu.format(label, "en", { sale: "no" })).toBe("Unavailable");
  });

  it.each(["10", NaN, Infinity, -Infinity])("rejects the amount %s", (price) => {
    expect(() => icu.format(usd, "en", { price })).toThrow(TypeError);
  });

  it.each([
    "currency",
    "::",
    "::currency",
    "::currency/",
    "::currency/US",
    "::currency/USDD",
    "::currency/US1",
    "::currency/ＵＳＤ",
    "::currency/USD/foo",
    "::currency/USD currency/USD",
    "::currency/USD currency/JPY",
    "::currency/USD percent",
  ])("rejects %s even in an unused branch", (style) => {
    const pattern = `{n, plural, one {OK} other {{price, number, ${style}}}}`;
    expect(() => icu.format(pattern, "en", { n: 1 })).toThrow(SyntaxError);
  });
});
