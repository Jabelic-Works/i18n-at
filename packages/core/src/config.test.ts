import { describe, it, expect, expectTypeOf } from "vitest";
import { mf1 } from "./mf1";
import {
  defineI18nConfig,
  DEFAULT_INTERPOLATION_FORMAT,
  type ExtractConfigLocales,
  type I18nConfig,
} from "./config";

describe("config", () => {
  describe("defineI18nConfig", () => {
    it("should return config with helper functions", () => {
      const config = defineI18nConfig({
        locales: {
          en: { name: "English" },
          ja: { name: "Japanese", direction: "ltr" },
        },
        defaultLocale: "en",
      });

      expect(config.defaultLocale).toBe("en");
      expectTypeOf(config.defaultLocale).toEqualTypeOf<"en">();
      expectTypeOf<ExtractConfigLocales<typeof config>>().toEqualTypeOf<"en" | "ja">();
      expectTypeOf(config.interpolationFormat).toEqualTypeOf<"legacy">();
      expect(config.localeKeys).toEqual(["en", "ja"]);
      expect(config.interpolationFormat).toBe(DEFAULT_INTERPOLATION_FORMAT);
    });

    it("rejects unknown settings while allowing locale metadata", () => {
      const locales = { en: { name: "English", direction: "ltr" } };
      const config = defineI18nConfig({
        locales,
        defaultLocale: "en",
        // @ts-expect-error Misspelled settings must be caught on configuration literals.
        interplationFormat: "none",
      });
      expect(config.getLocaleConfig("en").direction).toBe("ltr");
      // @ts-expect-error The default must be present in locales.
      defineI18nConfig({ locales, defaultLocale: "ja" });
    });

    it("preserves the fallback when the input format is optional", () => {
      const locales = { en: { name: "English" } };
      function resolve(config: I18nConfig<typeof locales> & { interpolationFormat?: "none" }) {
        return defineI18nConfig(config).interpolationFormat;
      }
      expectTypeOf(resolve).returns.toEqualTypeOf<"none" | "legacy">();
      expect(resolve({ locales, defaultLocale: "en" })).toBe("legacy");
      expect(resolve({ locales, defaultLocale: "en", interpolationFormat: "none" })).toBe("none");
    });

    it("keeps both formats when only one configuration branch sets a format", () => {
      const defaults = { locales: { en: { name: "English" } }, defaultLocale: "en" } as const;
      const resolve = (intl: boolean) =>
        defineI18nConfig(intl ? { ...defaults, interpolationFormat: "intl" } : defaults);
      expectTypeOf(resolve(true).interpolationFormat).toEqualTypeOf<"intl" | "legacy">();
      expect(resolve(true).interpolationFormat).toBe("intl");
      expect(resolve(false).interpolationFormat).toBe("legacy");
    });

    it("allows existing settings objects with additional application metadata", () => {
      const settings = {
        locales: { en: { name: "English" } },
        defaultLocale: "en",
        interpolationFormat: "none",
        version: 1,
      } as const;
      const config = defineI18nConfig(settings);
      expectTypeOf(config.interpolationFormat).toEqualTypeOf<"none">();
      expect(config.interpolationFormat).toBe("none");
    });

    it("should validate locales with isValidLocale", () => {
      const config = defineI18nConfig({
        locales: {
          en: { name: "English" },
          ja: { name: "Japanese" },
        },
        defaultLocale: "en",
      });

      expect(config.isValidLocale("en")).toBe(true);
      expect(config.isValidLocale("ja")).toBe(true);
      expect(config.isValidLocale("fr")).toBe(false);
      expect(config.isValidLocale(123)).toBe(false);
    });

    it("recognizes only the locale keys defined by the application", () => {
      const config = defineI18nConfig({
        locales: { en: { name: "English" } },
        defaultLocale: "en",
      });
      expect(config.isValidLocale("en")).toBe(true);
      expect(config.isValidLocale("toString")).toBe(false);
      expect(config.isValidLocale("constructor")).toBe(false);
    });

    it("accepts a locale with an inherited name when explicitly configured", () => {
      const config = defineI18nConfig({
        locales: { constructor: { name: "Custom locale" } },
        defaultLocale: "constructor",
      });
      expect(config.localeKeys).toEqual(["constructor"]);
      expect(config.isValidLocale("constructor")).toBe(true);
    });

    it("should get locale config with getLocaleConfig", () => {
      const config = defineI18nConfig({
        locales: {
          en: { name: "English" },
          ja: { name: "Japanese" },
        },
        defaultLocale: "en",
      });

      expect(config.getLocaleConfig("en")).toEqual({
        name: "English",
      });
      expect(config.getLocaleConfig("ja")).toEqual({ name: "Japanese" });
    });

    it("keeps existing string configurations and infers explicit MF1 opt-in", () => {
      const locales = { en: { name: "English" } };
      const config: I18nConfig<typeof locales> = { locales, defaultLocale: "en" };
      const mode: string = config.interpolationFormat ?? "legacy";
      expect(mode).toBe("legacy");
      const explicitLocales = defineI18nConfig<typeof locales>(config);
      expectTypeOf(explicitLocales.interpolationFormat).toExtend<string>();

      const explicit: I18nConfig<typeof locales, typeof mf1> = {
        ...config,
        interpolationFormat: mf1,
      };
      expect(defineI18nConfig(explicit).interpolationFormat).toBe(mf1);
      const explicitMf1 = defineI18nConfig<typeof locales>({ ...config, interpolationFormat: mf1 });
      expectTypeOf(explicitMf1.interpolationFormat).toEqualTypeOf<typeof mf1>();
      const inferred = defineI18nConfig({ ...config, interpolationFormat: mf1 });
      expectTypeOf(inferred.interpolationFormat).toEqualTypeOf<typeof mf1>();
      expectTypeOf<ExtractConfigLocales<typeof inferred>>().toEqualTypeOf<"en">();
    });

    it("should support custom interpolation format", () => {
      const config = defineI18nConfig({
        locales: {
          en: { name: "English" },
        },
        defaultLocale: "en",
        interpolationFormat: "intl",
      });

      expect(config.interpolationFormat).toBe("intl");
      expectTypeOf(config.interpolationFormat).toEqualTypeOf<"intl">();
    });
  });
});
