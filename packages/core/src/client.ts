import { useContext } from "react";
import { LocaleContext } from "./client-provider";
import type { InterpolationFormat } from "./config";
import { getI18n } from "./translator";
import type { MessageNode, Messages } from "./types";

export function useLocale<T extends string>(): T {
  const locale = useContext(LocaleContext);
  if (!locale) {
    throw new Error("useLocale must be used inside I18nClientProvider");
  }
  return locale as T;
}

export function useI18n<
  const TMessages extends Messages<MessageNode, string>,
  Format extends InterpolationFormat = "legacy",
>(messages: TMessages, interpolationFormat?: Format) {
  return getI18n<TMessages, keyof TMessages, Format>(messages, useLocale(), interpolationFormat);
}
