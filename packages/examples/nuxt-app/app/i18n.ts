import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/vue";

const { messages } = defineMessages({
  "en-US": {
    language: "Language",
    welcome: "Welcome, {name}!",
    name: "Your name",
    guest: "Guest",
    hint: "Edit your name or switch languages to change the greeting.",
  },
  "ja-JP": {
    language: "言語",
    welcome: "{name} さん、ようこそ！",
    name: "お名前",
    guest: "ゲスト",
    hint: "名前を入力したり、言語を切り替えたりして、挨拶の変化を試せます。",
  },
  "zh-CN": {
    language: "语言",
    welcome: "欢迎，{name}！",
    name: "你的名字",
    guest: "访客",
    hint: "修改名字或切换语言，看看问候语如何变化。",
  },
});

type Locale = keyof typeof messages;
export const languages = {
  "en-US": "English",
  "ja-JP": "日本語",
  "zh-CN": "中文",
} satisfies Record<Locale, string>;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && Object.hasOwn(messages, value);
}

export const i18n = createI18n({ messages, locale: "en-US" });
export const { useI18n } = i18n;
