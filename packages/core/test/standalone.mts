import { defineMessages, getI18n } from "i18n-at";
import { getI18n as getServerI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { hello: "Hello, {name}!" },
  ja: { hello: "こんにちは、{name}さん！" },
});

for (const translate of [getI18n, getServerI18n]) {
  const { t, m } = translate(messages, "ja");
  // Verify that the declarations expose the exact key for editor completion.
  type Params = Parameters<typeof t<typeof m.hello>>[1];
  const params: string extends keyof Params ? never : Params = { name: "Ada" };
  if (t(m.hello, params) !== "こんにちは、Adaさん！") {
    throw new Error("Unexpected translation");
  }
}
