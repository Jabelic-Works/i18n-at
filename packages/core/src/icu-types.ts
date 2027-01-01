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
export type IcuArgument = [string, Choice | Styled | "simple"];

// Skip prose in one step, so long translations don't exhaust TypeScript's recursion limit.
type Before<
  Text extends string,
  Stop extends string,
> = Text extends `${infer Prefix}${Stop}${string}` ? Prefix : Text;
type Literal<Text extends string> = Before<Before<Before<Text, "{">, "}">, "'">;

// The first brace after a selector opens a branch. Only the immediate
// enclosing choice determines whether # can start a quote.
export type IcuArguments<
  Text extends string,
  Stack extends string[] = [],
  InSelectors extends boolean = false,
  Found extends IcuArgument = never,
> = Text extends `${Literal<Text>}${infer Char}${infer Rest}`
  ? InSelectors extends true
    ? Char extends "}"
      ? Stack extends [string, ...infer Outer extends string[]]
        ? IcuArguments<Rest, Outer, false, Found>
        : Found
      : IcuArguments<Rest, Stack, Char extends "{" ? false : true, Found>
    : Char extends "'"
      ? Rest extends `'${infer Tail}`
        ? IcuArguments<Tail, Stack, false, Found>
        : Rest extends `${"{" | "}" | (Stack[0] extends PluralChoice ? "#" : never)}${string}`
          ? IcuArguments<AfterQuote<Rest>, Stack, false, Found>
          : IcuArguments<Rest, Stack, false, Found>
      : Char extends "{"
        ? Rest extends `${infer Head}}${infer Tail}`
          ? Head extends `${infer Name},${infer Spec}`
            ? Trim<Before<Spec, ",">> extends infer Kind extends string
              ? Kind extends Choice
                ? IcuArguments<`${Spec}}${Tail}`, [Kind, ...Stack], true, Found | [Trim<Name>, Kind]>
                : IcuArguments<Tail, Stack, false, Found | [Trim<Name>, Kind & Styled]>
              : never
            : IcuArguments<Tail, Stack, false, Found | [Trim<Head>, "simple"]>
          : Found
        : IcuArguments<Rest, Stack, Char extends "}" ? true : false, Found>
  : Found;

type KeysFor<Args extends IcuArgument, Kind extends Choice | Styled> = Extract<Args, [string, Kind]>[0];

// All numeric uses can share a key. A string selector needs a separate key.
export type IcuValue<Args extends IcuArgument, K extends string> =
  (K extends KeysFor<Args, PluralChoice | Styled> ? number : string | number) &
  (K extends KeysFor<Args, "select"> ? string : string | number);
