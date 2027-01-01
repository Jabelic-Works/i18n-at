type Space =
  | " "
  | "\t"
  | "\n"
  | "\v"
  | "\f"
  | "\r"
  | "\u0085"
  | "\u200e"
  | "\u200f"
  | "\u2028"
  | "\u2029";
type Trim<S extends string> = S extends `${Space}${infer T}` | `${infer T}${Space}` ? Trim<T> : S;

type AfterQuote<Text extends string> = Text extends `${string}'${infer Tail}`
  ? Tail extends `'${infer Rest}`
    ? AfterQuote<Rest>
    : Tail
  : "";

type PluralChoice = "plural" | "selectordinal";
type Choice = PluralChoice | "select";
type Styled = "number" | "date" | "time";
export type Mf1Argument = [string, Choice | Styled | "simple"];

// Skip prose in one step, so long translations don't exhaust TypeScript's recursion limit.
type Before<
  Text extends string,
  Stop extends string,
> = Text extends `${infer Prefix}${Stop}${string}` ? Prefix : Text;
type Literal<Text extends string> = Before<Before<Before<Text, "{">, "}">, "'">;

// The first brace after a selector opens a branch. Only the immediate
// enclosing choice determines whether # can start a quote.
export type Mf1Arguments<
  Text extends string,
  Stack extends string[] = [],
  InSelectors extends boolean = false,
  Found extends Mf1Argument = never,
> = Text extends `${Literal<Text>}${infer Char}${infer Rest}`
  ? InSelectors extends true
    ? Char extends "}"
      ? Stack extends [string, ...infer Outer extends string[]]
        ? Mf1Arguments<Rest, Outer, false, Found>
        : Found
      : Mf1Arguments<Rest, Stack, Char extends "{" ? false : true, Found>
    : Char extends "'"
      ? Rest extends `'${infer Tail}`
        ? Mf1Arguments<Tail, Stack, false, Found>
        : Rest extends `${"{" | "}" | (Stack[0] extends PluralChoice ? "#" : never)}${string}`
          ? Mf1Arguments<AfterQuote<Rest>, Stack, false, Found>
          : Mf1Arguments<Rest, Stack, false, Found>
      : Char extends "{"
        ? Rest extends `${infer Head}}${infer Tail}`
          ? Head extends `${infer Name},${infer Spec}`
            ? Trim<Before<Spec, ",">> extends infer Kind extends string
              ? Kind extends Choice
                ? Mf1Arguments<`${Spec}}${Tail}`, [Kind, ...Stack], true, Found | [Trim<Name>, Kind]>
                : Mf1Arguments<Tail, Stack, false, Found | [Trim<Name>, Kind & Styled]>
              : never
            : Mf1Arguments<Tail, Stack, false, Found | [Trim<Head>, "simple"]>
          : Found
        : Mf1Arguments<Rest, Stack, Char extends "}" ? true : false, Found>
  : Found;

type KeysFor<Args extends Mf1Argument, Kind extends Choice | Styled> = Extract<Args, [string, Kind]>[0];

// All numeric uses can share a key. A string selector needs a separate key.
export type Mf1Value<Args extends Mf1Argument, K extends string> =
  (K extends KeysFor<Args, PluralChoice | Styled> ? number : string | number) &
  (K extends KeysFor<Args, "select"> ? string : string | number);
