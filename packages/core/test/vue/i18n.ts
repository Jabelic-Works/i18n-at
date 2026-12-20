import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/vue";

const { messages } = defineMessages({
  en: { title: "Home", welcome: "Hello, {name}!" },
  ja: { title: "ホーム", welcome: "{name}さん、ようこそ！" },
});

export const i18n = createI18n({ messages, locale: "en" });
export const { useI18n } = i18n;
