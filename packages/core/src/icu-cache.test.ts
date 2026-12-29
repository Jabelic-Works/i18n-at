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
});
