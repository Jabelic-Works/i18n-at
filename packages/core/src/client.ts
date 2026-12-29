import type { icu } from "./icu";
import { useContext } from "react";
import { LocaleContext } from "./client-provider";
import type { InterpolationFormat } from "./config";
import { getI18n, type Translator } from "./translator";
import type { Messages } from "./types";

export function useLocale<T extends string>(): T {
  const locale = useContext(LocaleContext);
  if (!locale) {
    throw new Error("useLocale must be used inside I18nClientProvider");
  }
  return locale as T;
}

export function useI18n<const M extends Messages>(
  messages: M,
  interpolationFormat?: "legacy",
): Translator<M[keyof M], "legacy">;
export function useI18n<const M extends Messages>(
  messages: M,
  interpolationFormat: "intl",
): Translator<M[keyof M], "intl">;
export function useI18n<const M extends Messages>(
  messages: M,
  interpolationFormat: "double",
): Translator<M[keyof M], "double">;
export function useI18n<const M extends Messages>(
  messages: M,
  interpolationFormat: "none",
): Translator<M[keyof M], "none">;
export function useI18n<const M extends Messages>(
  messages: M,
  interpolationFormat: typeof icu,
): Translator<M[keyof M], typeof icu>;
export function useI18n<
  const M extends Messages,
  Format extends InterpolationFormat | undefined = InterpolationFormat | undefined,
>(messages: M, interpolationFormat: Format): Translator<M[keyof M], Format>;
export function useI18n<M extends Messages>(
  messages: M,
  interpolationFormat?: InterpolationFormat,
) {
  return getI18n<M, keyof M>(messages, useLocale(), interpolationFormat);
}
