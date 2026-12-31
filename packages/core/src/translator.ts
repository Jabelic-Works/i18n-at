import type { icu } from "./icu";
import type { InterpolationFormat, ResolvedFormat } from "./config";
import { at } from "./define-messages";
import type { MessageNode, Messages, TranslateFn } from "./types";
import { getValueFromPath, interpolateMessage } from "./utils";

export type Translator<Tree extends MessageNode, Format extends InterpolationFormat | undefined> = {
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
  interpolationFormat: typeof icu,
): Translator<M[L], typeof icu>;
export function getI18n<
  const M extends Messages,
  L extends keyof M = keyof M,
  Format extends InterpolationFormat | undefined = InterpolationFormat | undefined,
>(messages: M, locale: L, interpolationFormat: Format): Translator<M[L], Format>;
export function getI18n<M extends Messages, L extends keyof M>(
  messages: M,
  locale: L,
  interpolationFormat?: InterpolationFormat,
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
