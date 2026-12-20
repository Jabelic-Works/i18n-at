import type { InterpolationFormat } from "./config";
import { at } from "./define-messages";
import type { MessageNode, Messages, TranslateFn } from "./types";
import { getValueFromPath, interpolateMessage } from "./utils";

export function getI18n<
  const TMessages extends Messages<MessageNode, string>,
  TLocale extends keyof TMessages = keyof TMessages,
  Format extends InterpolationFormat = "legacy",
>(messages: TMessages, locale: TLocale, interpolationFormat?: Format) {
  const m = at(locale, messages);
  const t: TranslateFn<string, TMessages[TLocale], Format> = (
    key: string,
    params?: Record<string, string | number>,
  ) => {
    const messageKey = String(key);
    const text = getValueFromPath(messages[locale], messageKey) ?? messageKey;
    return interpolateMessage(text, params, interpolationFormat);
  };

  return { t, m };
}
