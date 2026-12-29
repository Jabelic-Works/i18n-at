import { icu } from "i18n-at/icu";
import { defineMessages, getI18n } from "i18n-at";
import { getI18n as getServerI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { hello: "Hello!" },
  ja: { hello: "こんにちは、{name}さん！" },
});

for (const translate of [getI18n, getServerI18n]) {
  const plural = translate(messages, "en", icu);
  const items = "{n, plural, one {# item} other {# items}}";
  type Count = Parameters<typeof plural.t<typeof items>>[1]["n"];
  const n: string extends Count ? never : Count = 2;
  if (plural.t(items, { n }) !== "2 items") throw new Error("Unexpected ICU plural");

  const en = translate(messages, "en");
  if (en.t(en.m.hello) !== "Hello!" || en.t("hello") !== "Hello!") {
    throw new Error("English should not require the Japanese placeholder");
  }
  const { t, m } = translate(messages, "ja");
  // Verify that the declarations expose the exact key for editor completion.
  type Params = Parameters<typeof t<typeof m.hello>>[1];
  const params: string extends keyof Params ? never : Params = { name: "Ada" };
  if (t(m.hello, params) !== "こんにちは、Adaさん！") {
    throw new Error("Unexpected translation");
  }
  const intl = translate<typeof messages>(messages, "en", "intl");
  if (intl.t("{{$literal}} {$name}", params) !== "{{$literal}} Ada") {
    throw new Error("Unexpected intl escaping");
  }
}
