import { describe, expect, it, vi } from "vitest";
import { createMf2, mf2 } from "./mf2";

const plain = createMf2({ bidiIsolation: "none" });

describe("MF2 text and variables", () => {
  it("isolates interpolated text by default and allows an explicit opt-out", () => {
    expect(mf2.format("Hi {$name}", "en", { name: "Ada" })).toBe("Hi \u2068Ada\u2069");
    expect(plain.format("Hi {$name}", "en", { name: "Ada" })).toBe("Hi Ada");
  });

  it("treats {name} as a literal and inserts the value of {$name} only once", () => {
    expect(plain.format("{name}: {$name}", "en", { name: "{$other}" })).toBe("name: {$other}");
  });

  it("preserves escaped braces and the contents of quoted literals", () => {
    const text = "\\{$skip\\} {|{$ignore}|} {$real}";
    expect(plain.format(text, "en", { real: "Ada" })).toBe("{$skip} {$ignore} Ada");
  });

  it("accepts flat dotted keys and canonically equivalent Unicode spellings", () => {
    expect(plain.format("{$user.name} {$café}", "en", { "user.name": "Ada", "cafe\u0301": 2 }))
      .toBe("Ada 2");
  });

  it("accepts non-enumerable own properties", () => {
    const params = Object.defineProperty({}, "name", { value: "Ada" });
    expect(plain.format("{$name}", "en", params)).toBe("Ada");
  });

  it("accepts explicit values for names that also exist on Object.prototype", () => {
    expect(plain.format("{$constructor}", "en", { constructor: "Ada" })).toBe("Ada");
    expect(plain.format("{$__proto__}", "en", { ["__proto__"]: "Ada" })).toBe("Ada");
  });

  it.each(["toString", "constructor.name", "__proto__", "role"])(
    "rejects inherited or missing $%s",
    (name) => {
      const params = Object.create({ role: "admin" });
      expect(() => plain.format(`{$${name}}`, "en", params)).toThrow("Variable not available");
    },
  );
});

describe("MF2 numeric functions", () => {
  it("formats the same number in the requested locale", () => {
    const text = "{$n :number}";
    expect(plain.format(text, "en-US", { n: 1234.5 })).toBe("1,234.5");
    expect(plain.format(text, "de-DE", { n: 1234.5 })).toBe("1.234,5");
  });

  it("reads options and operands from the current call", () => {
    const text = "{$n :number minimumFractionDigits=$digits}";
    expect(plain.format(text, "en", { n: 2, digits: 2 })).toBe("2.00");
    expect(plain.format(text, "en", { n: 3, digits: 1 })).toBe("3.0");
  });

  it("supports integer, currency, percent and offset expressions", () => {
    expect(plain.format("{$n :integer}", "en", { n: 3.8 })).toBe("4");
    expect(plain.format("{$n :currency currency=$code}", "en-US", { n: 2, code: "USD" }))
      .toBe("$2.00");
    expect(plain.format("{$n :percent}", "en", { n: 0.25 })).toBe("25%");
    expect(plain.format("{$n :offset subtract=1}", "en", { n: 3 })).toBe("2");
  });

  it("accepts numeric strings and throws on invalid operands", () => {
    expect(plain.format("{$n :number}", "en", { n: "2" })).toBe("2");
    expect(() => plain.format("{$n :number}", "en", { n: "two" })).toThrow("not numeric");
  });
});

describe("MF2 declarations and matching", () => {
  it("resolves input options from local declarations even when parameters shadow them", () => {
    const text = `.local $digits = {2}
.input {$n :number minimumFractionDigits=$digits}
{{{$n}}}`;
    expect(plain.format(text, "en", { n: 1 })).toBe("1.00");
    expect(plain.format(text, "en", { n: 1, digits: 3 })).toBe("1.00");
  });

  it("uses the current input for local options and keeps selectors bound to the result", () => {
    const text = `.local $digits = {$precision :integer}
.input {$n :number minimumFractionDigits=$digits}
.match $n
one {{One}}
* {{{$n}}}`;
    expect(plain.format(text, "en", { n: 1, precision: 0 })).toBe("One");
    expect(plain.format(text, "en", { n: 1, precision: 2 })).toBe("1.00");
    expect(() => plain.format(text, "en", { precision: 2 })).toThrow("$n");
  });

  it("tries an exact match, a plural category and the fallback in order", () => {
    const files = `.input {$n :number}
.match $n
0 {{Empty}}
one {{One file}}
* {{{$n} files}}`;
    expect(plain.format(files, "en", { n: 0 })).toBe("Empty");
    expect(plain.format(files, "en", { n: 1 })).toBe("One file");
    expect(plain.format(files, "en", { n: 2 })).toBe("2 files");
    expect(plain.format(files, "ja", { n: 1 })).toBe("1 files");
  });

  it("derives a local selector and resolves variables in the selected pattern", () => {
    const welcome = `.local $role = {$account :string}
.match $role
admin {{Welcome {$name}}}
* {{Welcome}}`;
    expect(plain.format(welcome, "en", { account: "reader" })).toBe("Welcome");
    expect(plain.format(welcome, "en", { account: "admin", name: "Ada" })).toBe("Welcome Ada");
    expect(() => plain.format(welcome, "en", { account: "admin" })).toThrow("$name");
  });

  it("throws for malformed syntax or a missing catch-all variant", () => {
    expect(() => plain.format("Hi {$name", "en")).toThrow();
    const files = ".input {$n :number}\n.match $n\none {{One file}}";
    expect(() => plain.format(files, "en", { n: 1 })).toThrow("missing-fallback");
  });

  it("rejects unknown functions and markup even in unselected variants", () => {
    const start = ".input {$n :number}\n.match $n\none {{One}}\n* ";
    expect(() => plain.format(start + "{{{$x :custom}}}", "en", { n: 1 }))
      .toThrow("Unsupported MF2 function: :custom");
    expect(() => plain.format(start + "{{{#b}Other{/b}}}", "en", { n: 1 }))
      .toThrow("MF2 markup");
  });
});

describe("MF2 compilation", () => {
  it("reuses a compiled message but never retains an oversized one", () => {
    const formatter = createMf2();
    const locales = vi.spyOn(Intl, "Locale");
    try {
      formatter.format("Hello", "en");
      const once = locales.mock.calls.length;
      expect(once).toBeGreaterThan(0);
      formatter.format("Hello", "en");
      expect(locales.mock.calls).toHaveLength(once);

      const long = "x".repeat(4097);
      formatter.format(long, "en");
      const before = locales.mock.calls.length;
      formatter.format(long, "en");
      expect(locales.mock.calls.length).toBeGreaterThan(before);
    } finally {
      locales.mockRestore();
    }
  });
});
