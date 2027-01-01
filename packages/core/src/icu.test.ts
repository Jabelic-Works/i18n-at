import { describe, expect, it } from "vitest";
import { icu } from "./icu";

describe("named arguments", () => {
  it("replaces {name} with the supplied text", () => {
    expect(icu.format("Hello, {name}!", "en", { name: "Ada" })).toBe("Hello, Ada!");
  });

  it("inserts a value containing braces literally", () => {
    expect(icu.format("Hello, { name }!", "en", { name: "{user}" })).toBe("Hello, {user}!");
  });

  it("formats numbers using the active locale", () => {
    expect(icu.format("{hours}", "en", { hours: 1.5 })).toBe("1.5");
    expect(icu.format("{hours}", "ru", { hours: 1.5 })).toBe("1,5");
  });

  it("treats inherited properties as missing arguments", () => {
    expect(() => icu.format("{constructor}", "en", {})).toThrow(
      "Missing interpolation parameter: constructor",
    );
  });
});

describe("number", () => {
  it("formats a decimal in the active locale", () => {
    const pattern = "{amount, number}";
    expect(icu.format(pattern, "en-US", { amount: 1234.5 })).toBe("1,234.5");
    expect(icu.format(pattern, "de-DE", { amount: 1234.5 })).toBe("1.234,5");
  });

  it("accepts text in a plain argument but requires a number for an explicit format", () => {
    expect(icu.format("{n}", "en", { n: "001" })).toBe("001");
    expect(() => icu.format("{n, number}", "en", { n: "001" })).toThrow(TypeError);
  });

  it.each([NaN, Infinity, -Infinity])("rejects %s", (n) => {
    expect(() => icu.format("{n, number, integer}", "en", { n })).toThrow(TypeError);
  });

  it.each([
    [2.5, "2"],
    [3.5, "4"],
    [-2.5, "-2"],
    [-3.5, "-4"],
  ])("integer rounds the tie %s to the even neighbor %s", (n, result) => {
    expect(icu.format("{n, number, integer}", "en", { n })).toBe(result);
  });

  it("formats a ratio as a percent and can reuse it as a decimal", () => {
    const pattern = "{rate, number, percent} = {rate, number}";
    expect(icu.format(pattern, "en-US", { rate: 0.25 })).toBe("25% = 0.25");
  });

  it("reads the formatted value only in the selected branch", () => {
    const pattern = "{state, select, ready {{ n , number , integer } {unit}} other {Pending}}";
    expect(icu.format(pattern, "en", { state: "waiting" })).toBe("Pending");
    expect(icu.format(pattern, "en", { state: "ready", n: 2.5, unit: "kg" })).toBe("2 kg");
  });

  it("keeps a quoted number format literal", () => {
    expect(icu.format("'{n, number, percent}' {x}", "en", { x: 1 })).toBe("{n, number, percent} 1");
  });

  it.each([
    "{n, number, unknown}",
    "{n, number, }",
    "{n, number, integer, percent}",
    "{n, number, integer {branch}}",
    "{n, number, ::percent}",
    "{n, number, integer",
  ])("rejects malformed or unsupported syntax in %s", (pattern) => {
    expect(() => icu.format(pattern, "en", { n: 1 })).toThrow(SyntaxError);
  });

  it("checks the style even when its branch is unused", () => {
    const pattern = "{n, plural, one {OK} other {{price, number, unknown}}}";
    expect(() => icu.format(pattern, "en", { n: 1 })).toThrow(SyntaxError);
  });
});

describe("plural", () => {
  const items = "{count, plural, =0 {No items} one {# item} other {# items}}";

  it.each([
    { count: 0, expected: "No items" },
    { count: 1, expected: "1 item" },
    { count: 2, expected: "2 items" },
  ])('English count $count → "$expected"', ({ count, expected }) => {
    expect(icu.format(items, "en", { count })).toBe(expected);
  });

  it.each([
    { locale: "en", count: 1, expected: "one" },
    { locale: "ja", count: 1, expected: "other" },
    { locale: "en", count: 2, expected: "other" },
    { locale: "ru", count: 2, expected: "few" },
    { locale: "ru", count: 1.5, expected: "other" },
  ])("$locale selects $expected for $count", ({ locale, count, expected }) => {
    const category = "{count, plural, one {one} few {few} many {many} other {other}}";
    expect(icu.format(category, locale, { count })).toBe(expected);
  });

  it("falls back to other when the matching category is absent", () => {
    expect(icu.format("{count, plural, other {Inbox (#)}}", "en", { count: 1 })).toBe("Inbox (1)");
  });

  describe("Russian file counts", () => {
    const files = `{count, plural,
      one {# файл}
      few {# файла}
      many {# файлов}
      other {# файла}
    }`;

    it.each([
      { count: 1, expected: "1 файл" },
      { count: 2, expected: "2 файла" },
      { count: 5, expected: "5 файлов" },
      { count: 21, expected: "21 файл" },
      { count: 1.5, expected: "1,5 файла" },
    ])('count $count → "$expected"', ({ count, expected }) => {
      expect(icu.format(files, "ru", { count })).toBe(expected);
    });

    it("uses the locale's thousands separator for #", () => {
      const grouped = new Intl.NumberFormat("ru").format(12345);
      expect(icu.format(files, "ru", { count: 12345 })).toBe(`${grouped} файлов`);
    });
  });

  it("matches an exact fractional value", () => {
    const duration = "{hours, plural, =1.5 {90 minutes} other {# hours}}";
    expect(icu.format(duration, "en", { hours: 1.5 })).toBe("90 minutes");
  });

  it("rejects a numeric string and names the plural argument", () => {
    expect(() => icu.format(items, "en", { count: "1" })).toThrow(
      new TypeError("Expected number for plural: count"),
    );
  });

  it.each([NaN, Infinity, -Infinity])("rejects a non-finite count of %s", (count) => {
    expect(() => icu.format(items, "en", { count })).toThrow(
      new TypeError("Invalid interpolation parameter: count"),
    );
  });
});

describe("plural with offset:1", () => {
  const guests = "{total, plural, offset:1 one {You and one guest} other {You and # guests}}";

  it("subtracts one before choosing the plural category", () => {
    expect(icu.format(guests, "en", { total: 2 })).toBe("You and one guest");
  });

  it("displays the remaining count in place of #", () => {
    expect(icu.format(guests, "en", { total: 4 })).toBe("You and 3 guests");
  });

  it("prefers an exact match on the original total over the adjusted category", () => {
    const pattern = "{total, plural, offset:1 one {one} other {other} =2 {exact match, # left}}";
    expect(icu.format(pattern, "en", { total: 2 })).toBe("exact match, 1 left");
  });

  it("keeps a negative remainder when the total is below the offset", () => {
    const pattern = "{total, plural, offset:1 one {one: #} other {other: #}}";
    expect(icu.format(pattern, "en", { total: 0 })).toBe("one: -1");
  });
});

describe("selectordinal", () => {
  const place = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}";

  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [23, "23rd"],
    [101, "101st"],
  ])('English rank %i → "%s"', (rank, expected) => {
    expect(icu.format(place, "en-US", { rank })).toBe(expected);
  });

  it("uses the Japanese other branch even for first place", () => {
    const ranking = "{rank, selectordinal, one {unexpected} other {第#位}}";
    expect(icu.format(ranking, "ja-JP", { rank: 1 })).toBe("第1位");
    expect(icu.format(ranking, "ja-JP", { rank: 2 })).toBe("第2位");
  });

  it("falls back to other when the matching ordinal category is absent", () => {
    const label = "{rank, selectordinal, one {#st} other {Place #}}";
    expect(icu.format(label, "en", { rank: 2 })).toBe("Place 2");
  });

  it("formats # using the locale's grouping rules for four-digit ranks", () => {
    const pattern = "{rank, selectordinal, other {Puesto #}}";
    const number = new Intl.NumberFormat("es-ES").format(1001);
    expect(icu.format(pattern, "es-ES", { rank: 1001 })).toBe(`Puesto ${number}`);
  });

  describe("ranking guests after the host", () => {
    const guests = "{n, selectordinal, offset:1 =1 {host} one {#st} two {#nd} other {'#' #th}}";

    it("matches the host before subtracting the offset", () => {
      expect(icu.format(guests, "en", { n: 1 })).toBe("host");
    });

    it("uses the adjusted rank for both the suffix and #", () => {
      expect(icu.format(guests, "en", { n: 2 })).toBe("1st");
      expect(icu.format(guests, "en", { n: 3 })).toBe("2nd");
    });

    it("keeps a quoted '#' literal next to the adjusted rank", () => {
      expect(icu.format(guests, "en", { n: 5 })).toBe("# 4th");
    });
  });

  it("requires the rank even when a branch contains no placeholders", () => {
    const label = "{rank, selectordinal, one {First} other {Next}}";
    expect(() => icu.format(label, "en")).toThrow("Missing interpolation parameter: rank");
  });

  it("rejects a numeric string and names the ordinal argument", () => {
    expect(() => icu.format(place, "en", { rank: "2" })).toThrow(
      new TypeError("Expected number for selectordinal: rank"),
    );
  });

  it.each([NaN, Infinity, -Infinity])("rejects a non-finite rank of %s", (rank) => {
    expect(() => icu.format(place, "en", { rank })).toThrow(TypeError);
  });
});

describe("select", () => {
  const action = "{role, select, admin {Edit} other {View}}";

  it("matches a string exactly", () => {
    expect(icu.format(action, "en", { role: "admin" })).toBe("Edit");
    expect(icu.format(action, "en", { role: "Admin" })).toBe("View");
  });

  it("falls back to other even for a name like constructor", () => {
    expect(icu.format(action, "en", { role: "constructor" })).toBe("View");
  });

  it("requires a string for the role argument", () => {
    expect(() => icu.format(action, "en", { role: 3 })).toThrow(TypeError);
  });
});

describe("nested choices", () => {
  const ownership = `{owner, select,
    me {Mine}
    other {{name} has {count, plural, one {# file} other {# files}}}
  }`;

  it("renders a plural inside the selected branch", () => {
    const params = { owner: "team", name: "Ada", count: 2 };
    expect(icu.format(ownership, "en", params)).toBe("Ada has 2 files");
  });

  it("allows missing arguments in an unselected branch", () => {
    expect(icu.format(ownership, "en", { owner: "me" })).toBe("Mine");
  });

  it("reports the missing argument in the selected branch", () => {
    expect(() => icu.format(ownership, "en", { owner: "team" })).toThrow(
      "Missing interpolation parameter: name",
    );
  });

  it("checks syntax even in an unselected branch", () => {
    const invalid = "{owner, select, me {Mine} other {{count, plural, one {# file}}}}";
    expect(() => icu.format(invalid, "en", { owner: "me" })).toThrow(SyntaxError);
  });

  it("treats # as text inside a select nested in a plural", () => {
    const pattern = "{count, plural, other {# files {tag, select, other {marked #}}}}";
    expect(icu.format(pattern, "en", { count: 2, tag: "new" })).toBe("2 files marked #");
  });

  it("restores the outer count after a nested plural", () => {
    const pattern = `{files, plural,
      other {# files in {folders, plural, other {# folders}} (# total)}
    }`;
    const params = { files: 5, folders: 2 };
    expect(icu.format(pattern, "en", params)).toBe("5 files in 2 folders (5 total)");
  });

  it("keeps # literal in a nested select and resumes the rank afterwards", () => {
    const result = `{rank, selectordinal,
      two {{team, select, red {Team #1} other {Team #2}} finished #nd}
      other {{name} finished in place #}
    }`;
    expect(icu.format(result, "en", { rank: 2, team: "red" })).toBe("Team #1 finished 2nd");
  });

  it("restores the outer count after an ordinal branch", () => {
    const result = "{total, plural, other {{rank, selectordinal, two {#nd} other {#th}} of #}}";
    expect(icu.format(result, "en", { total: 12, rank: 2 })).toBe("2nd of 12");
  });

  it("keeps braces literal in an ordinal quote starting with #", () => {
    const pattern = "{rank, selectordinal, other {'#{hidden}' # for {name}}}";
    expect(icu.format(pattern, "en", { rank: 7, name: "Ada" })).toBe("#{hidden} 7 for Ada");
  });

  it("checks ordinal syntax even in an unselected branch", () => {
    const pattern = "{status, select, pending {Pending} other {{rank, selectordinal, one {#st}}}}";
    expect(() => icu.format(pattern, "en", { status: "pending" })).toThrow(SyntaxError);
  });
});

describe("apostrophes and literal text", () => {
  it.each([
    ["keeps contractions and # in plain text", "Don't forget #1", "Don't forget #1"],
    ["decodes a doubled apostrophe", "It''s a test", "It's a test"],
    ["decodes doubled apostrophes inside quotes", "'{it''s}'", "{it's}"],
    ["ends an open quote at the end of the message", "'{unclosed", "{unclosed"],
  ])("%s", (_, pattern, expected) => {
    expect(icu.format(pattern, "en")).toBe(expected);
  });

  it("resumes interpolation after a quoted placeholder", () => {
    const pattern = "'{name}' becomes {name}";
    expect(icu.format(pattern, "en", { name: "Ada" })).toBe("{name} becomes Ada");
  });

  it("distinguishes a quoted '#' from the plural count", () => {
    const pattern = "{ count , plural , other {Ticket '#'#}}";
    expect(icu.format(pattern, "en", { count: 12 })).toBe("Ticket #12");
  });

  it("keeps braces literal inside a quote that starts with #", () => {
    const pattern = "{count, plural, other {Use '#{name}' for # files}}";
    expect(icu.format(pattern, "en", { count: 2 })).toBe("Use #{name} for 2 files");
  });

  it("decodes apostrophes and quoted placeholders inside a plural branch", () => {
    const pattern = "{count, plural, other {# files in Tom''s '{folder}'}}";
    expect(icu.format(pattern, "en", { count: 2 })).toBe("2 files in Tom's {folder}");
  });
});

describe("invalid syntax", () => {
  it.each([
    ["an empty argument", "{}"],
    ["an unclosed argument", "Hello {name"],
    ["an unmatched closing brace", "Hello }"],
    ["an unclosed plural", "{n, plural, other {#}"],
    ["a plural without other", "{n, plural, one {one}}"],
    ["a selectordinal without other", "{n, selectordinal, one {first}}"],
    ["an unknown ordinal category", "{n, selectordinal, first {#st} other {#}}"],
    ["a negative ordinal offset", "{n, selectordinal, offset:-1 other {#}}"],
    ["a select without other", "{s, select, yes {Yes}}"],
    ["a duplicate branch", "{n, plural, other {a} other {b}}"],
    ["equivalent exact selectors", "{n, plural, =0 {a} =0.0 {b} other {c}}"],
    ["a negative offset", "{n, plural, offset:-1 other {#}}"],
    ["a missing space after the offset", "{n, plural, offset:1one {a} other {b}}"],
    ["a second offset", "{n, plural, offset:2 offset:1 other {#}}"],
    ["an unknown category", "{n, plural, wrong {a} other {b}}"],
    ["a non-numeric exact selector", "{n, plural, =x {a} other {b}}"],
  ])("rejects %s", (_, pattern) => {
    expect(() => icu.format(pattern, "en")).toThrow(SyntaxError);
  });

  it("allows 64 nested choices and rejects the 65th", () => {
    const nested = (depth: number) =>
      "{n, plural, other {".repeat(depth) + "#" + "}}".repeat(depth);
    expect(icu.format(nested(64), "en", { n: 2 })).toBe("2");
    expect(() => icu.format(nested(65), "en")).toThrow(SyntaxError);
  });
});

describe("unsupported ICU syntax", () => {
  it.each([
    ["ordinal", "{rank, ordinal}"],
    ["date", "{day, date}"],
    ["time", "{start, time}"],
    ["choice", "{n, choice, 0#none}"],
  ])("rejects %s with a SyntaxError", (_, pattern) => {
    expect(() => icu.format(pattern, "en")).toThrow(SyntaxError);
  });
});
