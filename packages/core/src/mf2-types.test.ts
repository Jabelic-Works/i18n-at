import { parseMessage, validate } from "messageformat";
import { describe, expect, expectTypeOf, it } from "vitest";
import type { Mf2Variables } from "./mf2-types";

// Compare the compiler's answer with the JS parser on the same messages.
function inputs(text: string) {
  return validate(parseMessage(text)).variables;
}

describe("MF2 external inputs", () => {
  it("ignores plain dollar signs and literal expressions", () => {
    const text = "Cost: $5. {name} {|{$ignored}|}";
    expectTypeOf<Mf2Variables<typeof text>>().toBeNever();
    expect(inputs(text)).toEqual(new Set());
  });

  it("keeps repeated, dotted and non-Latin names as flat keys", () => {
    const text = "Hi {$user.name}, {$名前} {$user.name} {$x-1}";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"user.name" | "名前" | "x-1">();
    expect(inputs(text)).toEqual(new Set(["user.name", "名前", "x-1"]));
  });

  it("ignores spacing and bidirectional controls around a name", () => {
    const text = "{　$\u2066name\u2069\t:string }";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"name">();
    expect(inputs(text)).toEqual(new Set(["name"]));
  });

  it("skips escaped braces and quoted pipes before a real placeholder", () => {
    const text = "\\{$skip\\} {|A \\| {$ignored}|} \\\\{$real}";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"real">();
    expect(inputs(text)).toEqual(new Set(["real"]));
  });

  it("collects variables in function options alongside the operand", () => {
    const text = "{$n :currency currency=$code minimumFractionDigits=$digits @id=|$skip|}";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"n" | "code" | "digits">();
    expect(inputs(text)).toEqual(new Set(["n", "code", "digits"]));
  });

  it("keeps inputs used by declarations and excludes derived locals", () => {
    const text = `.input {$n :number minimumFractionDigits=$digits}
.local $rest = {$n :offset subtract=$offset}
.local $display = {$rest}
{{Remaining: {$display}}}`;
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"n" | "digits" | "offset">();
    expect(inputs(text)).toEqual(new Set(["n", "digits", "offset"]));
  });

  it("treats .local inside a pattern as ordinary prose", () => {
    const text = "{{.local $alias = {$alias}}}";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"alias">();
    expect(inputs(text)).toEqual(new Set(["alias"]));
  });

  it("finds variables in every variant and ignores quoted match keys", () => {
    const text = `.local $kind = {$role :string}
.input {$n :number}
.match $kind $n
|{$hidden}| one {{Item | {$item} |}}
* * {{{$n} {$items}}}`;
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"role" | "n" | "item" | "items">();
    expect(inputs(text)).toEqual(new Set(["role", "n", "item", "items"]));
  });

  it("removes aliases independently for each locale", () => {
    const en = ".local $name = {|Ada|}\n{{Hello {$name}}}";
    const ja = "{$name}さん";
    expectTypeOf<Mf2Variables<typeof en>>().toBeNever();
    expectTypeOf<Mf2Variables<typeof en | typeof ja>>().toEqualTypeOf<"name">();
    expect(inputs(en)).toEqual(new Set());
    expect(inputs(ja)).toEqual(new Set(["name"]));
  });

  it("compares literal spellings at compile time while the parser normalizes names", () => {
    const text = ".input {$café}\n{{{$cafe\u0301}}}";
    expectTypeOf<Mf2Variables<typeof text>>().toEqualTypeOf<"café" | "cafe\u0301">();
    expect(inputs(text)).toEqual(new Set(["café"]));
  });

  it("can skip more than a thousand characters of prose", () => {
    type Ten<T extends string> = `${T}${T}${T}${T}${T}${T}${T}${T}${T}${T}`;
    type Paragraph = Ten<Ten<Ten<"ab">>>;
    expectTypeOf<Mf2Variables<`${Paragraph}{$end}`>>().toEqualTypeOf<"end">();
  });

  it("leaves dynamic messages open to runtime arguments", () => {
    expectTypeOf<Mf2Variables<string>>().toBeNever();
  });
});
