import { createI18n } from "i18n-at/solid";

export const { I18nProvider, useI18n } = createI18n({
  messages: {
    en: { title: "Home", welcome: "Hello, {name}!" },
    ja: { title: "ホーム", welcome: "{name}さん、ようこそ！" },
  },
  locale: "en",
});
