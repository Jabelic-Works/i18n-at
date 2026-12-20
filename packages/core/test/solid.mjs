// The default Node export is Solid's server runtime. Run with --conditions=browser.
import assert from "node:assert/strict";
import {
  createComponent,
  createMemo,
  createRoot,
  createRenderEffect,
  flatten,
  flush,
} from "solid-js";
import { createI18n } from "i18n-at/solid";

const { I18nProvider, useI18n } = createI18n({
  messages: {
    en: { title: "Home", welcome: "Hello, {name}!" },
    ja: { title: "ホーム", welcome: "{name}さん、ようこそ！" },
  },
  locale: "en",
});

createRoot((dispose) => {
  try {
    const setters = [];
    const rendered = [];
    function Child() {
      const { t, m, setLocale } = useI18n();
      setters.push(setLocale);
      return createMemo(() => t("title") + " / " + t(m().welcome, { name: "Ada" }));
    }

    for (let i = 0; i < 2; i++) {
      const view = createComponent(I18nProvider, {
        get children() {
          return createComponent(Child, {});
        },
      });
      createRenderEffect(
        () => flatten(view),
        (text) => {
          rendered[i] = text;
        },
      );
    }
    flush();
    assert.deepEqual(rendered, ["Home / Hello, Ada!", "Home / Hello, Ada!"]);
    setters[0]("ja");
    flush();
    assert.deepEqual(rendered, ["ホーム / Adaさん、ようこそ！", "Home / Hello, Ada!"]);
  } finally {
    dispose();
  }
});
