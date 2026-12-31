import { icu } from "./icu";
import { computed, createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, expectTypeOf, it } from "vitest";
import { defineMessages } from "./define-messages";
import { createI18n } from "./vue";

const { messages } = defineMessages({
  en: { home: { title: "Home", welcome: "Hello, {name}!" } },
  ja: { home: { title: "ホーム", welcome: "{name}さん、ようこそ！" } },
});
const i18n = createI18n({ messages, locale: "en" });

it("tracks locale switches after destructuring and isolates app instances", () => {
  const app = createSSRApp({}).use(i18n);
  const other = createSSRApp({}).use(i18n);
  const { locale, t, m } = app.runWithContext(i18n.useI18n);
  const welcome = computed(() => t(m.value.home.welcome, { name: "Ada" }));
  const title = computed(() => t("home.title"));
  expect(welcome.value).toBe("Hello, Ada!");
  expect(title.value).toBe("Home");
  app.runWithContext(i18n.useI18n).locale.value = "ja";
  expect(locale.value).toBe("ja");
  expect(welcome.value).toBe("Adaさん、ようこそ！");
  expect(title.value).toBe("ホーム");
  expect(other.runWithContext(i18n.useI18n).locale.value).toBe("en");
});

it("provides the configured format to nested components during SSR", async () => {
  const plugin = createI18n({
    messages: { en: { label: "Total: {{count}} {currency}" } },
    locale: "en",
    interpolationFormat: "double",
  });
  const Child = {
    setup() {
      const { m, t } = plugin.useI18n();
      return () => h("span", t(m.value.label, { count: 3 }));
    },
  };
  const app = createSSRApp({ render: () => h(Child) }).use(plugin);
  expect(await renderToString(app)).toBe("<span>Total: 3 {currency}</span>");
});

it("requires the matching plugin", () => {
  const other = createI18n({ messages, locale: "ja" });
  expect(() => createSSRApp({}).use(other).runWithContext(i18n.useI18n)).toThrow("app.use");
});

function translate(format?: "none") {
  const plugin = createI18n({ messages, locale: "en", interpolationFormat: format });
  return createSSRApp({}).use(plugin).runWithContext(plugin.useI18n).t;
}

it("requires legacy parameters when a forwarded format can be undefined", () => {
  const t = translate();
  // @ts-expect-error An omitted format defaults to legacy interpolation.
  expect(() => t("home.welcome")).toThrow("Missing interpolation parameter: name");
  expect(t("home.welcome", { name: "Ada" })).toBe("Hello, Ada!");
  expect(translate("none")("home.welcome", { name: "Ada" })).toBe("Hello, {name}!");
});

it("allows literal placeholders when interpolation is always disabled", () => {
  const plugin = createI18n({ messages, locale: "en", interpolationFormat: "none" });
  const { t } = createSSRApp({}).use(plugin).runWithContext(plugin.useI18n);
  expect(t("home.welcome")).toBe("Hello, {name}!");
});

it("defaults to legacy when the message type is explicit", () => {
  const catalog = { en: { help: "Use {$name}" } } as const;
  const plugin = createI18n<typeof catalog>({ messages: catalog, locale: "en" });
  const { t } = createSSRApp({}).use(plugin).runWithContext(plugin.useI18n);
  expect(t("help")).toBe("Use {$name}");
});

it("retains locale and interpolation types and reports missing values at runtime", () => {
  const { t, m, locale } = createSSRApp({}).use(i18n).runWithContext(i18n.useI18n);
  expectTypeOf(locale.value).toEqualTypeOf<"en" | "ja">();
  expectTypeOf<Parameters<typeof t<typeof m.value.home.welcome>>[1]>().toEqualTypeOf<{
    name: string | number;
  }>();
  expect(t(m.value.home.title)).toBe("Home");
  // @ts-expect-error A literal message requires name.
  expect(() => t(m.value.home.welcome)).toThrow("Missing interpolation parameter: name");
  // @ts-expect-error A path requires the same parameter.
  expect(() => t("home.welcome", { other: "Ada" })).toThrow(
    "Missing interpolation parameter: name",
  );
  // @ts-expect-error Only locales present in the catalog can be selected.
  createI18n({ messages, locale: "fr" });
  // @ts-expect-error A misspelled setting would silently select legacy interpolation.
  createI18n({ messages, locale: "en", interplationFormat: "none" });
});

it("reselects cardinal and ordinal categories when the Vue locale changes", () => {
  const items = "{n, plural, one {one} other {many}}";
  const place = "{rank, selectordinal, two {#nd} other {#}}";
  const plugin = createI18n({
    messages: { en: { items, place }, ja: { items, place } },
    locale: "en",
    interpolationFormat: icu,
  });
  const { t, m, locale } = createSSRApp({}).use(plugin).runWithContext(plugin.useI18n);
  expect(t(m.value.items, { n: 1 })).toBe("one");
  expect(t(m.value.place, { rank: 2 })).toBe("2nd");
  locale.value = "ja";
  expect(t("items", { n: 1 })).toBe("many");
  expect(t("place", { rank: 2 })).toBe("2");
  // @ts-expect-error ICU counters require numbers.
  expect(() => t(m.value.items, { n: "1" })).toThrow(TypeError);
});
