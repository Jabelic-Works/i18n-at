import { describe, expectTypeOf, it } from "vitest";
import type { Mf1Arguments, Mf1Value } from "./mf1-types";

// The compiler checks these examples during `pnpm --filter i18n-at typecheck`.
describe("Mf1Arguments", () => {
  it("finds no arguments in plain text", () => {
    expectTypeOf<Mf1Arguments<"No files">>().toBeNever();
  });

  it("trims whitespace and lists a repeated name once", () => {
    type Args = Mf1Arguments<"Hello, { name }! Welcome back, {name}.">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"]>();
  });

  it("preserves each use of a name across possible translations", () => {
    type English = "{count, plural, one {# file} other {# files}}";
    type Japanese = "{count} 件のファイル";
    type Args = Mf1Arguments<English | Japanese>;
    expectTypeOf<Args>().toEqualTypeOf<["count", "plural"] | ["count", "simple"]>();
  });

  it("keeps the argument after an integer style and skips quoted formats", () => {
    type Args = Mf1Arguments<"'{ignored, number}' { n , number , integer } {label}">;
    expectTypeOf<Args>().toEqualTypeOf<["n", "number"] | ["label", "simple"]>();
  });

  it("resumes the enclosing choice after a numeric placeholder", () => {
    type Args = Mf1Arguments<`{kind, select,
      ratio {{n, number, percent}}
      other {{n, number}}
    }{label}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["kind", "select"] | ["n", "number"] | ["label", "simple"]
    >();
  });

  it("counts only the plural argument, ignoring offset, selectors and #", () => {
    type Args = Mf1Arguments<`{ total , plural ,
      offset:1 =0 {Nobody} one {You and one guest} other {You and # guests}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<["total", "plural"]>();
  });

  it("collects arguments from every select branch, including other", () => {
    type Args = Mf1Arguments<`{channel, select,
      email {Email {address}}
      sms {Text {phone}}
      other {Contact {name}}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["channel", "select"] | ["address", "simple"] | ["phone", "simple"] | ["name", "simple"]
    >();
  });

  it("finds an ordinal inside a select and continues past its branches", () => {
    type Args = Mf1Arguments<`{state, select,
      done {{ rank , selectordinal , offset:1 =1 {Host} one {#st} other {#{suffix}}}}
      other {Pending}
    } in {event}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["state", "select"] | ["rank", "selectordinal"] | ["suffix", "simple"] | ["event", "simple"]
    >();
  });

  it("continues after a nested plural and after the outer select", () => {
    type Args = Mf1Arguments<`{status, select,
      ready {{count, plural, one {# file} other {# files}} for {owner}}
      other {Pending}
    } in {folder}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["status", "select"] | ["count", "plural"] | ["owner", "simple"] | ["folder", "simple"]
    >();
  });
});

describe("MF1 apostrophes", () => {
  it("ignores quoted placeholders and resumes at the closing apostrophe", () => {
    type Args = Mf1Arguments<"'{it''s {hidden}}' belongs to {owner}">;
    expectTypeOf<Args>().toEqualTypeOf<["owner", "simple"]>();
  });

  it("keeps arguments after contractions and doubled apostrophes", () => {
    type Args = Mf1Arguments<"Don't skip {name} or ''{title}''">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"] | ["title", "simple"]>();
  });

  it("treats an unclosed quote as literal text through the end of the message", () => {
    type Args = Mf1Arguments<"{name} wrote '{example}">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"]>();
  });

  it("quotes # only in the immediate plural branch", () => {
    type Args = Mf1Arguments<`{count, plural,
      other {{tag, select, other {'#{id}' label}} '#{hidden}' #}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["count", "plural"] | ["tag", "select"] | ["id", "simple"]
    >();
  });

  it("ignores braces in a quote starting with # inside an ordinal branch", () => {
    type Args = Mf1Arguments<"{rank, selectordinal, other {'#{hidden}' # for {name}}}">;
    expectTypeOf<Args>().toEqualTypeOf<["rank", "selectordinal"] | ["name", "simple"]>();
  });
});

describe("Mf1Value", () => {
  it("accepts text or a number for a simple placeholder", () => {
    type Args = Mf1Arguments<"Hello, {name}!">;
    expectTypeOf<Mf1Value<Args, "name">>().toEqualTypeOf<string | number>();
  });

  it("gives each argument its own type in a mixed message", () => {
    type Args = Mf1Arguments<`{owner, select,
      me {Mine}
      other {{name} has {count, plural, one {# file} other {# files}}}
    }`>;
    expectTypeOf<Mf1Value<Args, "owner">>().toEqualTypeOf<string>();
    expectTypeOf<Mf1Value<Args, "name">>().toEqualTypeOf<string | number>();
    expectTypeOf<Mf1Value<Args, "count">>().toEqualTypeOf<number>();
  });

  it("requires a number for a plural even when the count also appears as text", () => {
    type Args = Mf1Arguments<"{count} {count, plural, one {file} other {files}}">;
    expectTypeOf<Mf1Value<Args, "count">>().toEqualTypeOf<number>();
  });

  it("requires a string for a select even when the selector also appears as text", () => {
    type Args = Mf1Arguments<"{role} {role, select, admin {access} other {view}}">;
    expectTypeOf<Mf1Value<Args, "role">>().toEqualTypeOf<string>();
  });

  it("requires a number across translations even if one locale uses a plain argument", () => {
    type Args = Mf1Arguments<"{n, number}" | "{n}">;
    expectTypeOf<Mf1Value<Args, "n">>().toEqualTypeOf<number>();
    expectTypeOf<Mf1Value<Args | ["n", "select"], "n">>().toBeNever();
  });

  it("accepts one number for both a rank and a count", () => {
    type Args = Mf1Arguments<"{n, selectordinal, other {#th}} of {n, plural, other {# entries}}">;
    expectTypeOf<Mf1Value<Args, "n">>().toEqualTypeOf<number>();
  });

  it("cannot use the same argument as a rank and a string selector", () => {
    type Args = Mf1Arguments<"{x, selectordinal, other {#}} {x, select, other {item}}">;
    expectTypeOf<Mf1Value<Args, "x">>().toBeNever();
  });

  it("cannot accept any value when a plural and a select share a name", () => {
    type Args = Mf1Arguments<"{x, plural, other {#}} {x, select, other {item}}">;
    expectTypeOf<Mf1Value<Args, "x">>().toBeNever();
  });
});
