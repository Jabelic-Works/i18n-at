import { renderToStaticMarkup } from "react-dom/server";
import { createComponent, createRoot, flatten } from "solid-js";
import { expect, it } from "vitest";
import { createSSRApp } from "vue";
import { I18nClientProvider, useI18n } from "./client-only";
import { mf1 } from "./mf1";
import { getI18n } from "./index";
import { createI18n as createSolidI18n } from "./solid";
import { createI18n as createVueI18n } from "./vue";

it.each([
  { message: "{n, number}", n: 1234.5, expected: "1,234.5" },
  { message: "{n, number, integer}", n: 2.5, expected: "2" },
  { message: "{n, number, percent}", n: 0.25, expected: "25%" },
  { message: "{n, number, ::currency/USD}", n: 1234, expected: "$1,234.00" },
  { message: "{n, date, long}", n: 1798644600000, expected: "December 30, 2026" },
  { message: "{n, time, short}", n: 1798644600000, expected: "3:30 PM" },
  { message: "{n, number, ::percent}", n: 0.25, expected: "0.25%" },
  { message: "{n, date, ::yMMMd}", n: 1798644600000, expected: "Dec 30, 2026" },
  { message: "{n, time, ::Hm}", n: 1798644600000, expected: "15:30" },
] as const)("renders $message consistently on the server and in React, Vue and Solid", ({
  message, n, expected,
}) => {
  const messages = { en: { label: message } };
  const options = { messages, locale: "en", interpolationFormat: mf1 } as const;
  expect(getI18n(messages, "en", mf1).t("label", { n })).toBe(expected);

  function Label() {
    return useI18n(messages, mf1).t("label", { n });
  }
  const html = renderToStaticMarkup(
    <I18nClientProvider locale="en"><Label /></I18nClientProvider>,
  );
  expect(html).toBe(expected);

  const vue = createVueI18n(options);
  const { t } = createSSRApp({}).use(vue).runWithContext(vue.useI18n);
  expect(t("label", { n })).toBe(expected);

  const solid = createSolidI18n(options);
  createRoot((dispose) => {
    try {
      const label = createComponent(solid.I18nProvider, {
        get children() {
          return solid.useI18n().t("label", { n });
        },
      });
      expect(flatten(label)).toBe(expected);
    } finally {
      dispose();
    }
  });
});
