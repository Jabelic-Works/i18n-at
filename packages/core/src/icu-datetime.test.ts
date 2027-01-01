import { describe, expect, expectTypeOf, it } from "vitest";
import { createIcu, icu } from "./icu";
import { getI18n } from "./index";

const at = Date.UTC(2026, 11, 30, 15, 30);
const day = "{at, date, long}";
const hour = "{at, time, short}";

describe("dates and times", () => {
  it("uses UTC by default even when the host has a different time zone", () => {
    expect(icu.format(day, "en-US", { at })).toBe("December 30, 2026");
    expect(createIcu().format(hour, "ja-JP", { at })).toBe("15:30");
  });

  it("uses the next calendar day in Tokyo for the same instant", () => {
    const tokyo = createIcu({ timeZone: "Asia/Tokyo" });
    expect(tokyo.format(day, "en-US", { at })).toBe("December 31, 2026");
    expect(tokyo.format(hour, "ja-JP", { at })).toBe("0:30");
    expect(icu.format(day, "en-US", { at })).toBe("December 30, 2026");
  });

  it.each(["short", "medium", "long", "full"] as const)("uses the locale's %s styles", (style) => {
    for (const locale of ["en-US", "de-DE"]) {
      const dateOptions = { timeZone: "UTC", dateStyle: style };
      const timeOptions = { timeZone: "UTC", timeStyle: style };
      const date = new Intl.DateTimeFormat(locale, dateOptions);
      const time = new Intl.DateTimeFormat(locale, timeOptions);
      expect(icu.format(`{at, date, ${style}}`, locale, { at })).toBe(date.format(at));
      expect(icu.format(`{at, time, ${style}}`, locale, { at })).toBe(time.format(at));
    }
  });

  it("defaults both styles to medium", () => {
    const explicit = "{at, date, medium} {at, time, medium}";
    expect(icu.format("{at, date} {at, time}", "en", { at })).toBe(
      icu.format(explicit, "en", { at }),
    );
  });

  it("skips the missing hour at the New York spring transition", () => {
    const ny = createIcu({ timeZone: "America/New_York" });
    const clock = (at: number) => ny.format(hour, "en-GB", { at });
    expect(clock(Date.UTC(2026, 2, 8, 6, 59))).toBe("01:59");
    expect(clock(Date.UTC(2026, 2, 8, 7, 0))).toBe("03:00");
  });

  it("repeats the hour at the New York fall transition", () => {
    const ny = createIcu({ timeZone: "America/New_York" });
    const clock = (at: number) => ny.format(hour, "en-GB", { at });
    expect(clock(Date.UTC(2026, 10, 1, 5, 59))).toBe("01:59");
    expect(clock(Date.UTC(2026, 10, 1, 6, 0))).toBe("01:00");
  });

  it("keeps concurrent server translations in their own time zones", async () => {
    async function render(timeZone: string) {
      const formatter = createIcu({ timeZone });
      const { t } = getI18n({ ja: { hour } }, "ja", formatter);
      await Promise.resolve();
      return t("hour", { at });
    }
    expect(await Promise.all([render("UTC"), render("Asia/Tokyo"), render("UTC")])).toEqual([
      "15:30", "0:30", "15:30",
    ]);
  });

  it("infers timestamp parameters for a nested message across locales", () => {
    const catalog = {
      en: { event: "{kind, select, live {{at, time}} other {{at, date, short}}} {name}" },
      ja: { event: "{name} {at}" },
    } as const;
    const { t, m } = getI18n<typeof catalog>(catalog, "en", createIcu());
    expectTypeOf<Parameters<typeof t<"event">>[1]>().toEqualTypeOf<{
      at: number;
      kind: string;
      name: string | number;
    }>();
    // @ts-expect-error The public API accepts milliseconds.
    expect(() => t(m.event, { kind: "live", at: new Date(), name: "Race" })).toThrow(TypeError);
    const key: string = "event";
    expect(() => t(key, { kind: "live", at: "noon", name: "Race" })).toThrow(TypeError);
  });

  it("rejects an invalid time zone when creating the formatter", () => {
    expect(() => createIcu({ timeZone: "Invalid/Zone" })).toThrow(RangeError);
  });

  it.each(["2026-12-30", NaN, Infinity, -Infinity])("rejects %s as a timestamp", (at) => {
    expect(() => icu.format(day, "en", { at })).toThrow(TypeError);
  });

  it.each([-8_640_000_000_000_000, 8_640_000_000_000_000])(
    "accepts the boundary %s and rejects one millisecond beyond it",
    (at) => {
      expect(() => icu.format(hour, "en", { at })).not.toThrow();
      expect(() => icu.format(hour, "en", { at: at + Math.sign(at) })).toThrow(TypeError);
    },
  );

  it("reads a timestamp only in the selected branch", () => {
    const pattern = "{state, select, ready {{at, time}} other {Pending}}";
    expect(icu.format(pattern, "en", { state: "waiting" })).toBe("Pending");
  });

  it.each(["{at, date, yyyy}", "{at, time, tiny}", "{at, time, }"])(
    "rejects %s even inside an unused branch",
    (invalid) => {
      const pattern = `{n, plural, one {OK} other {${invalid}}}`;
      expect(() => icu.format(pattern, "en", { n: 1 })).toThrow(SyntaxError);
    },
  );
});
