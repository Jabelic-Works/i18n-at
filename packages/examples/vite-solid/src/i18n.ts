import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/solid";

const { messages } = defineMessages({
  "en-US": {
    language: "Language",
    greeting: "Greetings from {place}!",
    loading: "Loading your postcard…",
    updating: "Loading the next postcard…",
    hint: "Switch languages to load a new postcard.",
    error: "Couldn’t load this postcard.",
    retry: "Try again",
  },
  "ja-JP": {
    language: "言語",
    greeting: "{place}からこんにちは！",
    loading: "ポストカードを読み込んでいます…",
    updating: "次のポストカードを読み込んでいます…",
    hint: "言語を切り替えると、新しいポストカードが届きます。",
    error: "ポストカードを読み込めませんでした。",
    retry: "もう一度試す",
  },
  "zh-CN": {
    language: "语言",
    greeting: "来自{place}的问候！",
    loading: "正在加载明信片…",
    updating: "正在加载下一张明信片…",
    hint: "切换语言，查看新的明信片。",
    error: "无法加载明信片。",
    retry: "重试",
  },
});

export type Locale = keyof typeof messages;
export const languages: { code: Locale; label: string }[] = [
  { code: "en-US", label: "English" },
  { code: "ja-JP", label: "日本語" },
  { code: "zh-CN", label: "中文" },
];

export const { I18nProvider, useI18n } = createI18n({ messages, locale: "en-US" });
