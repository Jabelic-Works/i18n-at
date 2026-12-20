import type { InterpolationFormat } from "./config";

// メッセージ構造の基本型
export interface MessageNode {
  [key: string]: string | MessageNode;
}

// メッセージ定義の型
export type Messages<
  T extends MessageNode,
  TLocales extends string = string,
> = {
  [L in TLocales]: T;
};

// メッセージオブジェクトから型レベルでロケールのメッセージを抽出
export type ExtractLocaleMessage<
  TMessages extends Messages<MessageNode, string>,
  TLocale extends string,
> = TLocale extends keyof TMessages ? TMessages[TLocale] : never;

// Mirror getValueFromPath, keeping the original text when the path is missing.
type MessageText<
  Tree,
  Key extends string,
  Original extends string = Key,
> = Tree extends MessageNode
  ? Key extends `${infer Head}.${infer Tail}`
    ? Head extends keyof Tree
      ? MessageText<Tree[Head], Tail, Original>
      : Original
    : Key extends keyof Tree
      ? Tree[Key] extends string
        ? Tree[Key]
        : Original
      : Original
  : Original;

type InvalidNameChar = "{" | "}" | " " | "\t" | "\n" | "\r";

// Legacy ignores any "{" immediately preceded by another "{". Double
// delimiters can overlap, so retry from the second brace of a rejected "{{".
type AfterRejectedOpen<
  Open extends string,
  Tail extends string,
> = Open extends "{{"
  ? `{${Tail}`
  : Open extends "{"
    ? Tail extends `{${infer Rest}`
      ? AfterRejectedOpen<Open, Rest>
      : Tail
    : Tail;

type PlaceholderNames<
  Text extends string,
  Open extends string,
  Close extends string,
> = Text extends `${string}${Open}${infer Name}${Close}${infer Rest}`
  ? Name extends "" | `${string}${InvalidNameChar}${string}`
    ? PlaceholderNames<
        AfterRejectedOpen<Open, `${Name}${Close}${Rest}`>,
        Open,
        Close
      >
    : Name | PlaceholderNames<Rest, Open, Close>
  : never;

type InterpolationKeys<
  Text extends string,
  Format extends InterpolationFormat,
> = Format extends "legacy"
  ? Exclude<PlaceholderNames<Text, "{", "}">, `$${string}`>
  : Format extends "intl"
    ? PlaceholderNames<Text, "{$", "}">
    : Format extends "double"
      ? PlaceholderNames<Text, "{{", "}}">
      : never;

type TranslationArgs<Names extends string> = [Names] extends [never]
  ? [params?: Record<string, string | number>]
  : [params: Record<Names, string | number>];

export type TranslateFn<
  K extends string = string,
  Tree extends MessageNode = Record<never, never>,
  Format extends InterpolationFormat = "legacy",
> = <Key extends K | string>(
  key: Key,
  ...args: TranslationArgs<InterpolationKeys<MessageText<Tree, Key>, Format>>
) => string;
