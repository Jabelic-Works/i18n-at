// lib/i18n/define-messages.ts
import type { Messages, MessageNode } from "./types";

// Infer the whole catalog so each locale retains its own string literals.
export function defineMessages<const Catalog extends Messages>(
  messages: Catalog,
): { messages: Catalog };
// Keep the explicit defineMessages<Tree, Locales>(...) signature.
export function defineMessages<const T extends MessageNode, const TLocales extends string>(
  messages: Messages<T, TLocales>,
): { messages: Messages<T, TLocales> };
export function defineMessages(messages: Messages) {
  return {
    messages,
  };
}

// 動的にロケールを指定
export const at = <TMessages extends Messages, T extends keyof TMessages>(
  locale: T,
  messages: TMessages,
): TMessages[T] => {
  return messages[locale];
};
