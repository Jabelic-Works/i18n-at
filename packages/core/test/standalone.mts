import { createIcu, icu } from "i18n-at/icu";
import { defineMessages, getI18n } from "i18n-at";
import { getI18n as getServerI18n } from "i18n-at/server";

const { messages } = defineMessages({
  en: { hello: "Hello!" },
  ja: { hello: "こんにちは、{name}さん！" },
});

for (const translate of [getI18n, getServerI18n]) {
  const formatted = translate(messages, "en", icu);
  const items = "{n, plural, one {# item} other {# items}}";
  type Count = Parameters<typeof formatted.t<typeof items>>[1]["n"];
  const n: string extends Count ? never : Count = 2;
  if (formatted.t(items, { n }) !== "2 items") throw new Error("Unexpected ICU plural");

  const place = "{rank, selectordinal, two {#nd} other {#}}";
  type Rank = Parameters<typeof formatted.t<typeof place>>[1]["rank"];
  const rank: string extends Rank ? never : Rank = 2;
  if (formatted.t(place, { rank }) !== "2nd") throw new Error("Unexpected ICU ordinal");

  const rate = "{n, number, percent}";
  type Ratio = Parameters<typeof formatted.t<typeof rate>>[1]["n"];
  const ratio: string extends Ratio ? never : Ratio = 0.25;
  if (formatted.t(rate, { n: ratio }) !== "25%") throw new Error("Unexpected ICU percent");

  const price = "{price, number, ::currency/JPY}";
  if (formatted.t(price, { price: 1234 }) !== "¥1,234") throw new Error("Unexpected ICU currency");

  const tokyo = translate(messages, "ja", createIcu({ timeZone: "Asia/Tokyo" }));
  const hour = "{at, time, short}";
  type Timestamp = Parameters<typeof tokyo.t<typeof hour>>[1]["at"];
  const at: string extends Timestamp ? never : Timestamp = 1798644600000;
  if (tokyo.t(hour, { at }) !== "0:30") throw new Error("Unexpected ICU time");

  const summary = "{at, date, ::yMMMd} {at, time, ::Hm} ({n, number, ::percent})";
  if (formatted.t(summary, { at, n: 0.25 }) !== "Dec 30, 2026 15:30 (0.25%)") {
    throw new Error("Unexpected ICU skeletons");
  }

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
