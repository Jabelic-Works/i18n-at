import type { InterpolationFormat } from "./config";
import { at } from "./define-messages";
import type { MessageNode, Messages, TranslateFn } from "./types";
import { getValueFromPath, interpolateMessage } from "./utils";

export function getI18n<
  TMessages extends Messages<MessageNode, string>,
  TLocale extends keyof TMessages = keyof TMessages,
>(messages: TMessages, locale: TLocale, interpolationFormat?: InterpolationFormat) {
  const m = at(locale, messages);
  const t: TranslateFn = (key, params) => {
    const messageKey = String(key);
    const text = getValueFromPath(messages[locale], messageKey) ?? messageKey;
    return params ? interpolateMessage(text, params, interpolationFormat) : text;
  };

  return { t, m };
}
