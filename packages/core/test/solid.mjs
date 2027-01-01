// The default Node export is Solid's server runtime. Run with --conditions=browser.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createMf2 } from "i18n-at/mf2";
import {
  createComponent,
  createMemo,
  createRoot,
  createRenderEffect,
  flatten,
  flush,
} from "solid-js";
import { createI18n } from "i18n-at/solid";

const legacy = createI18n({
  messages: {
    en: { title: "Home", welcome: "Hello, {name}!" },
    ja: { title: "ホーム", welcome: "{name}さん、ようこそ！" },
  },
  locale: "en",
});

createRoot((dispose) => {
  function checkSwitching({ I18nProvider, useI18n }) {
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
  }

  try {
    checkSwitching(legacy);
    // Exercise both built entry points with the optional engine installed.
    const cjs = createRequire(import.meta.url)("i18n-at/mf2");
    for (const create of [createMf2, cjs.createMf2]) {
      checkSwitching(createI18n({
        messages: {
          en: { title: "Home", welcome: "Hello, {$name}!" },
          ja: { title: "ホーム", welcome: "{$name}さん、ようこそ！" },
        },
        locale: "en",
        interpolationFormat: create({ bidiIsolation: "none" }),
      }));
    }
  } finally {
    dispose();
  }
});
