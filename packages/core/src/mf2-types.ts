// Extract inputs from valid MF2 literals. Syntax validation belongs to the runtime parser.
type Bidi = "\u061c" | "\u200e" | "\u200f" | "\u2066" | "\u2067" | "\u2068" | "\u2069";
type Space = " " | "\t" | "\n" | "\r" | "\u3000" | Bidi;
type TrimStart<S extends string> = S extends `${Space}${infer Rest}` ? TrimStart<Rest> : S;
type DropFirst<S extends string> = S extends `${infer _}${infer Rest}` ? Rest : "";
type Before<S extends string, Stop extends string> =
  S extends `${infer Prefix}${Stop}${string}` ? Prefix : S;

// TypeScript compares literal spellings. Use consistent NFC names in a typed catalog.
type Name<S extends string, Acc extends string = ""> =
  S extends `${infer Char}${infer Tail}`
    ? Char extends Space | "}" | "="
      ? Acc
      : Name<Tail, `${Acc}${Char}`>
    : Acc;

// A quoted literal can contain braces, dollar signs and escaped pipes.
type AfterLiteral<S extends string> =
  S extends `${Before<Before<S, "\\">, "|">}${infer Char}${infer Tail}`
    ? Char extends "\\" ? AfterLiteral<DropFirst<Tail>> : Tail
    : "";

// Return the remaining text with the variables in both the operand and options.
type Expression<S extends string, Found extends string = never> =
  S extends `${Before<Before<Before<S, "$">, "}">, "|">}${infer Char}${infer Tail}`
    ? Char extends "}"
      ? [Tail, Found]
      : Char extends "|"
        ? Expression<AfterLiteral<Tail>, Found>
        : Expression<Tail, Found | Name<TrimStart<Tail>>>
    : ["", Found];

// Skip runs of ordinary prose in one step, including long translations.
type Prose<S extends string> = Before<Before<Before<S, "{">, "}">, "\\">;
type Keys<S extends string> = Before<Before<S, "{">, "|">;

// A variant alternates between match keys and a {{pattern}}. Pipes in the
// pattern are ordinary text. Its opening and closing braces come in pairs.
type Patterns<S extends string, InPattern extends boolean, Found extends string = never> =
  S extends `${InPattern extends true ? Prose<S> : Keys<S>}${infer Char}${infer Tail}`
    ? InPattern extends false
      ? Char extends "|"
        ? Patterns<AfterLiteral<Tail>, false, Found>
        : Patterns<DropFirst<Tail>, true, Found>
      : Char extends "\\"
        ? Patterns<DropFirst<Tail>, true, Found>
        : Char extends "}"
          ? Patterns<DropFirst<Tail>, false, Found>
          : Expression<Tail> extends [infer Rest extends string, infer Names extends string]
            ? Patterns<Rest, true, Found | Names>
            : never
    : Found;

type Body<S extends string> = S extends `.match${string}` | `{{${string}`
  ? Patterns<S, false>
  : Patterns<S, true>;

// Each selector must have an annotated declaration. Its external inputs are
// already covered by .input or by the right-hand side of .local.
type Inputs<S extends string, Found extends string = never, Locals extends string = never> =
  S extends `.input${string}{${infer Tail}`
    ? Expression<Tail> extends [infer Rest extends string, infer Names extends string]
      ? Inputs<TrimStart<Rest>, Found | Names, Locals>
      : never
    : S extends `.local${string}$${infer Alias}=${string}{${infer Tail}`
      ? Expression<Tail> extends [infer Rest extends string, infer Names extends string]
        ? Inputs<TrimStart<Rest>, Found | Names, Locals | Name<TrimStart<Alias>>>
        : never
      : Exclude<Found | Body<S>, Locals>;

// Distribute before removing aliases. A local name in one locale may be an input in another.
export type Mf2Variables<Text extends string> = Text extends unknown
  ? Inputs<TrimStart<Text>>
  : never;
