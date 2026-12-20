import assert from "node:assert/strict";
import { createComponent } from "solid-js";
import { renderToString } from "solid-js/web";
import { I18nProvider, useI18n } from "./i18n.mjs";

function Child() {
  const { locale, setLocale, m, t } = useI18n();
  assert.equal(t("title"), "Home");
  setLocale("ja");
  return [locale(), m().title, t("title")].join(" / ");
}

const html = renderToString(() =>
  createComponent(I18nProvider, {
    get children() {
      return createComponent(Child, {});
    },
  }),
);
assert.equal(html, "ja / ホーム / ホーム");
