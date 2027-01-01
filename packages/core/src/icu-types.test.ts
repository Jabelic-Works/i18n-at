import { describe, expectTypeOf, it } from "vitest";
import type { IcuArguments, IcuValue } from "./icu-types";

// The compiler checks these examples during `pnpm --filter i18n-at typecheck`.
describe("IcuArguments", () => {
  it("finds no arguments in plain text", () => {
    expectTypeOf<IcuArguments<"No files">>().toBeNever();
  });

  it("trims whitespace and lists a repeated name once", () => {
    type Args = IcuArguments<"Hello, { name }! Welcome back, {name}.">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"]>();
  });

  it("preserves each use of a name across possible translations", () => {
    type English = "{count, plural, one {# file} other {# files}}";
    type Japanese = "{count} 件のファイル";
    type Args = IcuArguments<English | Japanese>;
    expectTypeOf<Args>().toEqualTypeOf<["count", "plural"] | ["count", "simple"]>();
  });

  it("keeps the argument after an integer style and skips quoted formats", () => {
    type Args = IcuArguments<"'{ignored, number}' { n , number , integer } {label}">;
    expectTypeOf<Args>().toEqualTypeOf<["n", "number"] | ["label", "simple"]>();
  });

  it("resumes the enclosing choice after a numeric placeholder", () => {
    type Args = IcuArguments<`{kind, select,
      ratio {{n, number, percent}}
      other {{n, number}}
    }{label}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["kind", "select"] | ["n", "number"] | ["label", "simple"]
    >();
  });

  it("counts only the plural argument, ignoring offset, selectors and #", () => {
    type Args = IcuArguments<`{ total , plural ,
      offset:1 =0 {Nobody} one {You and one guest} other {You and # guests}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<["total", "plural"]>();
  });

  it("collects arguments from every select branch, including other", () => {
    type Args = IcuArguments<`{channel, select,
      email {Email {address}}
      sms {Text {phone}}
      other {Contact {name}}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["channel", "select"] | ["address", "simple"] | ["phone", "simple"] | ["name", "simple"]
    >();
  });

  it("finds an ordinal inside a select and continues past its branches", () => {
    type Args = IcuArguments<`{state, select,
      done {{ rank , selectordinal , offset:1 =1 {Host} one {#st} other {#{suffix}}}}
      other {Pending}
    } in {event}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["state", "select"] | ["rank", "selectordinal"] | ["suffix", "simple"] | ["event", "simple"]
    >();
  });

  it("continues after a nested plural and after the outer select", () => {
    type Args = IcuArguments<`{status, select,
      ready {{count, plural, one {# file} other {# files}} for {owner}}
      other {Pending}
    } in {folder}`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["status", "select"] | ["count", "plural"] | ["owner", "simple"] | ["folder", "simple"]
    >();
  });
});

describe("ICU apostrophes", () => {
  it("ignores quoted placeholders and resumes at the closing apostrophe", () => {
    type Args = IcuArguments<"'{it''s {hidden}}' belongs to {owner}">;
    expectTypeOf<Args>().toEqualTypeOf<["owner", "simple"]>();
  });

  it("keeps arguments after contractions and doubled apostrophes", () => {
    type Args = IcuArguments<"Don't skip {name} or ''{title}''">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"] | ["title", "simple"]>();
  });

  it("treats an unclosed quote as literal text through the end of the message", () => {
    type Args = IcuArguments<"{name} wrote '{example}">;
    expectTypeOf<Args>().toEqualTypeOf<["name", "simple"]>();
  });

  it("quotes # only in the immediate plural branch", () => {
    type Args = IcuArguments<`{count, plural,
      other {{tag, select, other {'#{id}' label}} '#{hidden}' #}
    }`>;
    expectTypeOf<Args>().toEqualTypeOf<
      ["count", "plural"] | ["tag", "select"] | ["id", "simple"]
    >();
  });

  it("ignores braces in a quote starting with # inside an ordinal branch", () => {
    type Args = IcuArguments<"{rank, selectordinal, other {'#{hidden}' # for {name}}}">;
    expectTypeOf<Args>().toEqualTypeOf<["rank", "selectordinal"] | ["name", "simple"]>();
  });
});

describe("IcuValue", () => {
  it("accepts text or a number for a simple placeholder", () => {
    type Args = IcuArguments<"Hello, {name}!">;
    expectTypeOf<IcuValue<Args, "name">>().toEqualTypeOf<string | number>();
  });

  it("gives each argument its own type in a mixed message", () => {
    type Args = IcuArguments<`{owner, select,
      me {Mine}
      other {{name} has {count, plural, one {# file} other {# files}}}
    }`>;
    expectTypeOf<IcuValue<Args, "owner">>().toEqualTypeOf<string>();
    expectTypeOf<IcuValue<Args, "name">>().toEqualTypeOf<string | number>();
    expectTypeOf<IcuValue<Args, "count">>().toEqualTypeOf<number>();
  });

  it("requires a number for a plural even when the count also appears as text", () => {
    type Args = IcuArguments<"{count} {count, plural, one {file} other {files}}">;
    expectTypeOf<IcuValue<Args, "count">>().toEqualTypeOf<number>();
  });

  it("requires a string for a select even when the selector also appears as text", () => {
    type Args = IcuArguments<"{role} {role, select, admin {access} other {view}}">;
    expectTypeOf<IcuValue<Args, "role">>().toEqualTypeOf<string>();
  });

  it("requires a number across translations even if one locale uses a plain argument", () => {
    type Args = IcuArguments<"{n, number}" | "{n}">;
    expectTypeOf<IcuValue<Args, "n">>().toEqualTypeOf<number>();
    expectTypeOf<IcuValue<Args | ["n", "select"], "n">>().toBeNever();
  });

  it("accepts one number for both a rank and a count", () => {
    type Args = IcuArguments<"{n, selectordinal, other {#th}} of {n, plural, other {# entries}}">;
    expectTypeOf<IcuValue<Args, "n">>().toEqualTypeOf<number>();
  });

  it("cannot use the same argument as a rank and a string selector", () => {
    type Args = IcuArguments<"{x, selectordinal, other {#}} {x, select, other {item}}">;
    expectTypeOf<IcuValue<Args, "x">>().toBeNever();
  });

  it("cannot accept any value when a plural and a select share a name", () => {
    type Args = IcuArguments<"{x, plural, other {#}} {x, select, other {item}}">;
    expectTypeOf<IcuValue<Args, "x">>().toBeNever();
  });
});
