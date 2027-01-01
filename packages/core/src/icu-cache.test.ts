import { describe, expect, it, vi } from "vitest";
import { cached } from "./icu-cache";
import { icu } from "./icu";

describe("ICU caches", () => {
  it("keeps existing entries when creating a new value fails", () => {
    const get = cached(2, (key) => {
      if (key === "invalid") throw new SyntaxError();
      return { key };
    });
    const first = get("first");
    const second = get("second");

    expect(() => get("invalid")).toThrow(SyntaxError);
    expect(get("first")).toBe(first);
    expect(get("second")).toBe(second);
  });

  it("keeps both entries when the newest entry is read again at capacity", () => {
    const get = cached(2, (key) => ({ key }));
    const first = get("first");
    const second = get("second");

    expect(get("second")).toBe(second);
    expect(get("first")).toBe(first);
  });

  it("evicts the least recently used entry when a third key is added", () => {
    const get = cached(2, (key) => ({ key }));
    const first = get("first");
    const second = get("second");

    expect(get("first")).toBe(first);
    const third = get("third");

    expect(get("first")).toBe(first);
    expect(get("third")).toBe(third);
    expect(get("second")).not.toBe(second);
  });

  it("skips plural rule creation for plain text", () => {
    const rules = vi.spyOn(Intl, "PluralRules");
    try {
      expect(icu.format("Don't forget #1", "fr-CA")).toBe("Don't forget #1");
      expect(rules).not.toHaveBeenCalled();
    } finally {
      rules.mockRestore();
    }
  });

  it("reuses number formats by locale and style without caching values", () => {
    const numbers = vi.spyOn(Intl, "NumberFormat");
    try {
      const percent = "{n, number, percent}";
      expect(icu.format(percent, "en-CA", { n: 0.25 })).toBe("25%");
      expect(icu.format("{n, number, integer}", "en-CA", { n: 0.25 })).toBe("0");
      expect(icu.format(percent, "fr-FR", { n: 0.25 })).toContain("25");
      expect(icu.format("Share: {n, number, percent}", "en-CA", { n: 0.5 })).toBe("Share: 50%");
      expect(numbers).toHaveBeenCalledTimes(3);
    } finally {
      numbers.mockRestore();
    }
  });

  it("creates cardinal and ordinal rules only when a category is needed and reuses each", () => {
    const count = "{n, plural, one {# file} other {# files}}";
    const rank = "{n, selectordinal, =0 {Unranked} two {#nd} other {#th}}";
    const rules = vi.spyOn(Intl, "PluralRules");
    try {
      expect(icu.format(rank, "en-GB", { n: 0 })).toBe("Unranked");
      expect(rules).not.toHaveBeenCalled();
      expect(icu.format(count, "en-GB", { n: 2 })).toBe("2 files");
      expect(rules).toHaveBeenCalledTimes(1);
      expect(icu.format(rank, "en-GB", { n: 2 })).toBe("2nd");
      expect(icu.format(count, "en-GB", { n: 22 })).toBe("22 files");
      expect(icu.format(rank, "en-GB", { n: 22 })).toBe("22nd");
      expect(rules).toHaveBeenCalledTimes(2);
    } finally {
      rules.mockRestore();
    }
  });
});
