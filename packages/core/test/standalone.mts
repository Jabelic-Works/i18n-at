import { defineMessages, getI18n } from "i18n-at";
import { getI18n as getServerI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { hello: "Hello, {name}!" },
  ja: { hello: "こんにちは、{name}さん！" },
});

for (const translate of [getI18n, getServerI18n]) {
  const { t, m } = translate(messages, "ja");
  if (t(m.hello, { name: "Ada" }) !== "こんにちは、Adaさん！") {
    throw new Error("Unexpected translation");
  }
}
