import type { mf1 } from "./mf1";
import type { mf2 } from "./mf2";
import type { InterpolationFormat, ResolvedFormat, TranslationFormat } from "./config";
import { at } from "./define-messages";
import type { MessageNode, Messages, TranslateFn } from "./types";
import { getValueFromPath, interpolateMessage } from "./utils";

export type Translator<Tree extends MessageNode, Format extends TranslationFormat | undefined> = {
  m: Tree;
  t: TranslateFn<string, Tree, ResolvedFormat<Format>>;
};

// With explicit message type arguments TypeScript defaults all remaining
// generics. Keep literal overloads so the format is still known in that case.
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat?: "legacy",
): Translator<M[L], "legacy">;
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat: "intl",
): Translator<M[L], "intl">;
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat: "double",
): Translator<M[L], "double">;
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat: "none",
): Translator<M[L], "none">;
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat: typeof mf1,
): Translator<M[L], typeof mf1>;
export function getI18n<const M extends Messages, L extends keyof M = keyof M>(
  messages: M,
  locale: L,
  interpolationFormat: typeof mf2,
): Translator<M[L], typeof mf2>;
// With explicit message types a string union must not pick up formatter arguments.
export function getI18n<
  const M extends Messages,
  L extends keyof M = keyof M,
  Format extends InterpolationFormat | undefined = InterpolationFormat | undefined,
>(messages: M, locale: L, interpolationFormat: Format): Translator<M[L], Format>;
export function getI18n<
  const M extends Messages,
  L extends keyof M = keyof M,
  Format extends TranslationFormat | undefined = TranslationFormat | undefined,
>(messages: M, locale: L, interpolationFormat: Format): Translator<M[L], Format>;
export function getI18n<M extends Messages, L extends keyof M>(
  messages: M,
  locale: L,
  interpolationFormat?: TranslationFormat,
) {
  const m = at(locale, messages);
  const t = (key: string, params?: Record<string, string | number>) => {
    const messageKey = String(key);
    const text = getValueFromPath(messages[locale], messageKey) ?? messageKey;
    if (typeof interpolationFormat === "object") {
      return interpolationFormat.format(text, String(locale), params);
    }
    return interpolateMessage(text, params, interpolationFormat);
  };

  return { t, m };
}
