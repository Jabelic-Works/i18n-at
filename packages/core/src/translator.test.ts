import { describe, expect, expectTypeOf, it } from "vitest";
import { defineMessages, getI18n, type MessageNode, type Messages } from "./index";

const { messages } = defineMessages({
  en: { home: { welcome: "Hello, {name}!" } },
  ja: { home: { welcome: "{name}さん、こんにちは！" } },
});

function translate<T extends Messages<MessageNode>>(
  catalog: T,
  path: string,
  params?: Record<string, string | number>,
) {
  const { t } = getI18n(catalog, "en");
  return params ? t(path, params) : t(path);
}

function translator(format?: "none") {
  return getI18n(messages, "en", format);
}

describe("getI18n", () => {
  it("requires only the selected locale's parameters for values and paths", () => {
    const { messages: greetings } = defineMessages({
      en: { greeting: "Welcome" },
      ja: { greeting: "{name}さん、こんにちは！" },
    });
    const en = getI18n(greetings, "en");
    const ja = getI18n(greetings, "ja");

    expectTypeOf(en.m.greeting).toEqualTypeOf<"Welcome">();
    expect(en.t(en.m.greeting)).toBe("Welcome");
    expect(en.t("greeting")).toBe("Welcome");
    expect(ja.t(ja.m.greeting, { name: "Ada" })).toBe("Adaさん、こんにちは！");
    // @ts-expect-error Japanese requires name even though English doesn't.
    expect(() => ja.t("greeting")).toThrow("Missing interpolation parameter: name");
    // @ts-expect-error The message value also requires name.
    expect(() => ja.t(ja.m.greeting)).toThrow("Missing interpolation parameter: name");
  });

  it("keeps a missing path literal while allowing an explicit constructor key", () => {
    const catalog = {
      en: { section: {}, constructor: { name: "Builder" } },
    } as const;
    const { t } = getI18n(catalog, "en");
    expect(t("section.constructor.name")).toBe("section.constructor.name");
    expect(t("constructor.name")).toBe("Builder");
  });

  it("interpolates a missing path as text without reading inherited messages", () => {
    const section = { title: "Files" };
    Object.setPrototypeOf(section, { "Hello {name}": "Inherited" });
    const { t } = getI18n({ en: { section } }, "en");
    expect(t("section.title")).toBe("Files");
    expect(t("section.Hello {name}", { name: "Ada" })).toBe("section.Hello Ada");
  });

  it("resolves numeric properties at any depth without coercing other strings", () => {
    const { t } = getI18n(
      { en: { errors: { 404: "Missing {page}", 500: { retry: "Wait {seconds}" } } } },
      "en",
    );
    expect(t("errors.404", { page: "home" })).toBe("Missing home");
    expect(t("errors.500.retry", { seconds: 5 })).toBe("Wait 5");
    expect(t("errors.0404")).toBe("errors.0404");
    // @ts-expect-error A numeric leaf requires page.
    expect(() => t("errors.404")).toThrow("Missing interpolation parameter: page");
    // @ts-expect-error The numeric intermediate key resolves to a message requiring seconds.
    expect(() => t("errors.500.retry", { page: 5 })).toThrow(
      "Missing interpolation parameter: seconds",
    );
  });

  it("validates dynamic paths and forwarded parameters in generic wrappers at runtime", () => {
    expect(translate(messages, "home.welcome", { name: "Ada" })).toBe("Hello, Ada!");
    expect(() => translate(messages, "home.welcome")).toThrow(
      "Missing interpolation parameter: name",
    );
  });

  it("retains the chosen format when the caller supplies the message type", () => {
    const { t } = getI18n<typeof messages>(messages, "en", "double");
    expect(t("{{count}} {literal}", { count: 2 })).toBe("2 {literal}");
    // @ts-expect-error The explicit message type must not disable parameter checks.
    expect(() => t("{{count}}")).toThrow("Missing interpolation parameter: count");
    expect(getI18n<typeof messages>(messages, "en", "none").t("home.welcome")).toBe(
      "Hello, {name}!",
    );
    expect(getI18n<typeof messages>(messages, "en").t("{{count}}")).toBe("{{count}}");
  });

  it("keeps string modes separate from MF1 with explicit message types", () => {
    const catalog = { en: { hello: "Hello {$name}", count: "{{n}} files" } } as const;
    function greet(mode: "intl" | "none") {
      const { t } = getI18n<typeof catalog>(catalog, "en", mode);
      expectTypeOf<keyof Parameters<typeof t<"hello">>[1]>().toEqualTypeOf<"name">();
      return t("hello", { name: "Ada" });
    }
    function files(mode?: "double") {
      const { t } = getI18n<typeof catalog, "en">(catalog, "en", mode);
      return t("count", { n: 2 });
    }
    expect(greet("intl")).toBe("Hello Ada");
    expect(greet("none")).toBe("Hello {$name}");
    expect(files("double")).toBe("2 files");
    expect(files()).toBe("{{n}} files");
  });

  it("accepts explicit message tree and locale types without widening the locale keys", () => {
    type Tree = { title: string };
    const { messages: titles } = defineMessages<Tree, "en" | "ja">({
      en: { title: "Title" },
      ja: { title: "タイトル" },
    });
    expectTypeOf<keyof typeof titles>().toEqualTypeOf<"en" | "ja">();
    const { t, m } = getI18n<typeof titles, "ja">(titles, "ja", "intl");
    expect(t(m.title)).toBe("タイトル");
    // @ts-expect-error The explicit catalog still restricts locale keys.
    getI18n<typeof titles>(titles, "fr", "intl");
  });

  it("accounts for the legacy fallback when forwarding an optional format", () => {
    const { t } = translator();
    // @ts-expect-error An undefined format defaults to legacy.
    expect(() => t("home.welcome")).toThrow("Missing interpolation parameter: name");
    expect(t("home.welcome", { name: "Ada" })).toBe("Hello, Ada!");
    expect(translator("none").t("home.welcome", { name: "Ada" })).toBe("Hello, {name}!");
  });

  it("requires exactly the parameters of the possible formats, including undefined", () => {
    const catalog = { en: { mixed: "{first} {$last} {{ignored}}" } } as const;
    const translateMixed = (format?: "intl") => getI18n(catalog, "en", format).t;
    const legacy = translateMixed();
    const intl = translateMixed("intl");
    type Params = Parameters<typeof legacy<"mixed">>[1];
    expectTypeOf<keyof Params>().toEqualTypeOf<"first" | "last">();
    const params = { first: "Ada", last: "Lovelace" };
    expect(legacy("mixed", params)).toBe("Ada {$last} {{ignored}}");
    expect(intl("mixed", params)).toBe("{first} Lovelace {{ignored}}");
    // @ts-expect-error The format may be undefined.
    expect(() => legacy("mixed", { last: "Lovelace" })).toThrow(
      "Missing interpolation parameter: first",
    );
    // @ts-expect-error The format may be intl.
    expect(() => intl("mixed", { first: "Ada" })).toThrow("Missing interpolation parameter: last");
  });

  it("keeps each locale independent and accepts both paths and message values", () => {
    const en = getI18n(messages, "en");
    const ja = getI18n(messages, "ja");

    expect(en.m).toBe(messages.en);
    expect(ja.m).toBe(messages.ja);
    expect(en.t("home.welcome", { name: "Ada" })).toBe("Hello, Ada!");
    expect(ja.t(ja.m.home.welcome, { name: "Ada" })).toBe("Adaさん、こんにちは！");
    expect(en.t("home.missing")).toBe("home.missing");
  });

  it("applies the selected interpolation format", () => {
    const { t } = getI18n({ en: { items: "{{count}} items" } }, "en", "double");
    expect(t("items", { count: 2 })).toBe("2 items");
    expect(getI18n(messages, "en", "none").t("home.welcome", { name: "Ada" })).toBe(
      "Hello, {name}!",
    );
  });

  it("infers the selected message tree and checks locale keys", () => {
    const catalog = { en: { title: "Title" }, ja: { label: "ラベル" } };
    expectTypeOf(getI18n(catalog, "ja").m).toEqualTypeOf(catalog.ja);
    // @ts-expect-error Only locales defined in messages are valid.
    getI18n(messages, "fr");
  });
});
