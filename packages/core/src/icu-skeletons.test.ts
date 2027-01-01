import { describe, expect, expectTypeOf, it } from "vitest";
import { createIcu, icu } from "./icu";
import { getI18n } from "./index";

describe("ICU skeletons", () => {
  it("scales a ratio for percent and preserves the value for ::percent", () => {
    const pattern = "{n, number, percent} vs {n, number, ::percent}";
    expect(icu.format(pattern, "en-US", { n: 0.25 })).toBe("25% vs 0.25%");
    expect(icu.format(pattern, "en-US", { n: 25 })).toBe("2,500% vs 25%");
  });

  it("rounds percent units to six fractional digits, keeping the sign", () => {
    const pattern = "{n, number, ::percent}";
    expect(icu.format(pattern, "en", { n: 0.1234565 })).toBe("0.123456%");
    expect(icu.format(pattern, "en", { n: -0.1255555 })).toBe("-0.125556%");
    expect(icu.format(pattern, "en", { n: -0 })).toBe("-0%");
  });

  it("uses the locale's percent sign placement alongside a currency", () => {
    const pattern = "{n, number, ::percent} / {n, number, ::currency/USD}";
    const amount = new Intl.NumberFormat("tr", { style: "currency", currency: "USD" });
    expect(icu.format(pattern, "tr", { n: 0.25 })).toBe(`%0,25 / ${amount.format(0.25)}`);
  });

  it("keeps calendar fields in local order and uses a 24-hour clock", () => {
    const pattern = "{at, date, ::yMMMd} {at, time, ::Hm}";
    const at = Date.UTC(2026, 11, 30, 15, 30);
    expect(icu.format(pattern, "en-US", { at })).toBe("Dec 30, 2026 15:30");
    expect(icu.format(pattern, "ja-JP", { at })).toBe("2026年12月30日 15:30");
    const tokyo = createIcu({ timeZone: "Asia/Tokyo" });
    expect(tokyo.format(pattern, "en-US", { at })).toBe("Dec 31, 2026 00:30");
    expect(tokyo.format(pattern, "ja-JP", { at })).toBe("2026年12月31日 0:30");
  });

  it("infers adjacent numeric arguments inside choices and ignores quoted text", () => {
    const text = `{kind, select, meeting {{at, date, ::yMMMd}{end, time, ::Hm}}
      other {'{ignored, time, ::Hm}' {rate, number, ::percent}}}{label}`;
    const { t } = getI18n({ en: { text } }, "en", icu);
    expectTypeOf<Parameters<typeof t<"text">>[1]>().toEqualTypeOf<{
      kind: string;
      at: number;
      end: number;
      rate: number;
      label: string | number;
    }>();
    expect(icu.format(text, "en", { kind: "rate", rate: 0.25, label: "!" })).toBe(
      "{ignored, time, ::Hm} 0.25%!",
    );
  });

  it.each([
    "number, ::unknown",
    "number, ::percent percent",
    "number, ::percent currency/USD",
    "number, ::percent/scale",
    "number, ::yMMMd",
    "date, ::unknown",
    "date, ::yMMMdHm",
    "date, ::yMMMd yMMMd",
    "date, ::Hm",
    "time, ::yMMMd",
    "time, ::Hms",
    "time, ::Hm ::Hm",
    "time, ::",
  ])("rejects %s in an unselected branch", (style) => {
    const pattern = `{n, plural, one {OK} other {{value, ${style}}}}`;
    expect(() => icu.format(pattern, "en", { n: 1 })).toThrow(SyntaxError);
  });
});
