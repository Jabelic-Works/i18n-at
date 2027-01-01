import type { Mf1Argument, Mf1Arguments, Mf1Value } from "./mf1-types";
import type { Mf2Variables } from "./mf2-types";
import type { TranslationFormat } from "./config";

// メッセージ構造の基本型
export interface MessageNode {
  [key: string]: string | MessageNode;
}

// メッセージ定義の型
export type Messages<T extends MessageNode = MessageNode, TLocales extends string = string> = {
  [L in TLocales]: T;
};

// メッセージオブジェクトから型レベルでロケールのメッセージを抽出
export type ExtractLocaleMessage<
  TMessages extends Messages<MessageNode, string>,
  TLocale extends string,
> = TLocale extends keyof TMessages ? TMessages[TLocale] : never;

// JavaScript stringifies numeric keys (404 matches "404", but not "0404").
type PathValue<Tree, Segment extends string> = Segment extends keyof Tree
  ? Tree[Segment]
  : Segment extends `${infer N extends number & keyof Tree}`
    ? Tree[N]
    : undefined;

// Mirror getValueFromPath, keeping the original text when the path is missing.
type MessageText<Tree, Key extends string, Original extends string = Key> = Tree extends MessageNode
  ? Key extends `${infer Head}.${infer Tail}`
    ? MessageText<PathValue<Tree, Head>, Tail, Original>
    : PathValue<Tree, Key> extends infer Value extends string
      ? Value
      : Original
  : Original;

// ECMAScript \s includes both WhiteSpace and LineTerminator characters.
type Whitespace =
  | "\t"
  | "\n"
  | "\v"
  | "\f"
  | "\r"
  | " "
  | "\u00a0"
  | "\u1680"
  | "\u2000"
  | "\u2001"
  | "\u2002"
  | "\u2003"
  | "\u2004"
  | "\u2005"
  | "\u2006"
  | "\u2007"
  | "\u2008"
  | "\u2009"
  | "\u200a"
  | "\u2028"
  | "\u2029"
  | "\u202f"
  | "\u205f"
  | "\u3000"
  | "\ufeff";

type InvalidNameChar = "{" | "}" | Whitespace;

// Legacy and intl ignore any "{" immediately preceded by another "{". Double
// delimiters can overlap, so retry from the second brace of a rejected "{{".
type AfterRejectedOpen<Open extends string, Tail extends string> = Open extends "{{"
  ? `{${Tail}`
  : Tail extends `{${infer Rest}`
    ? AfterRejectedOpen<Open, Rest>
    : Tail;

type PlaceholderNames<
  Text extends string,
  Open extends string,
  Close extends string,
  Names extends string = never,
> = Text extends `${string}${Open}${infer Name}${Close}${infer Rest}`
  ? Name extends "" | `${string}${InvalidNameChar}${string}`
    ? PlaceholderNames<AfterRejectedOpen<Open, `${Name}${Close}${Rest}`>, Open, Close, Names>
    : PlaceholderNames<Rest, Open, Close, Names | Name>
  : Names;

type IntlName<Name extends string> = Name extends `$${infer Key}` ? Exclude<Key, ""> : never;

type InterpolationKeys<
  Text extends string,
  Format extends TranslationFormat,
> = Format extends "legacy"
  ? Exclude<PlaceholderNames<Text, "{", "}">, `$${string}`>
  : Format extends "intl"
    ? IntlName<PlaceholderNames<Text, "{", "}">>
    : Format extends "double"
      ? PlaceholderNames<Text, "{{", "}}">
      : never;

type TranslationArgs<Names extends string, Args extends Mf1Argument = never> = [
  Names | Args[0],
] extends [never]
  ? [params?: Record<string, string | number>]
  : [params: { [K in Names | Args[0]]: Mf1Value<Args, K> }];

type ArgsFor<Text extends string, Format extends TranslationFormat> = TranslationArgs<
  InterpolationKeys<Text, Format> | (Format extends { kind: "mf2" } ? Mf2Variables<Text> : never),
  Format extends { kind: "mf1" } ? Mf1Arguments<Text> : never
>;

export type TranslateFn<
  K extends string = string,
  Tree extends MessageNode = Record<never, never>,
  Format extends TranslationFormat = "legacy",
> = <Key extends K | string>(
  key: Key,
  ...args: string extends Key ? TranslationArgs<never> : ArgsFor<MessageText<Tree, Key>, Format>
) => string;
