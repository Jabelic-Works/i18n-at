import type { mf1 } from "./mf1";
import type { mf2 } from "./mf2";

/** The four built-in string modes, compatible with 0.5 configurations. */
export type InterpolationFormat = "none" | "intl" | "legacy" | "double";
/** All formats accepted by the translator, including opt-in formatters. */
export type TranslationFormat = InterpolationFormat | typeof mf1 | typeof mf2;
export const DEFAULT_INTERPOLATION_FORMAT = "legacy" satisfies TranslationFormat;

export type ResolvedFormat<Format extends TranslationFormat | undefined> =
  Format extends undefined
    ? typeof DEFAULT_INTERPOLATION_FORMAT
    : Format extends string
      ? Extract<InterpolationFormat, Format>
      : Format extends { kind: infer Kind }
        ? Extract<TranslationFormat, { kind: Kind }>
        : never;

export interface LocaleConfig {
  name: string; // 表示名
}

export interface I18nConfig<
  TLocales extends Record<string, LocaleConfig>,
  Format extends TranslationFormat = InterpolationFormat,
> {
  locales: TLocales;
  defaultLocale: keyof TLocales;
  fallbackLocale?: keyof TLocales;
  interpolationFormat?: Format;
}

export type ConfigFormat<Input> = Input extends {
  interpolationFormat?: TranslationFormat | undefined;
}
  ? ResolvedFormat<Input["interpolationFormat"]>
  : typeof DEFAULT_INTERPOLATION_FORMAT;

type Locales = Record<string, LocaleConfig>;
// Inferred configurations may opt in to an object formatter without a type annotation.
type ConfigInput<T extends Locales> = I18nConfig<T, TranslationFormat>;
type DefinedConfig<T extends Locales, Input extends ConfigInput<T>> = Omit<
  ConfigInput<T> & Input,
  "interpolationFormat"
> & {
  readonly interpolationFormat: ConfigFormat<Input>;
  readonly localeKeys: Array<keyof T>;
  readonly isValidLocale: (locale: unknown) => locale is keyof T;
  readonly getLocaleConfig: (locale: keyof T) => T[keyof T];
};

type FormatterConfig<T extends Locales, F extends typeof mf1 | typeof mf2> = I18nConfig<T, F> & {
  interpolationFormat: F;
};

// Infer complete inputs, but keep string modes when the caller supplies only the locale type.
export function defineI18nConfig<
  const T extends Locales,
  const Input extends ConfigInput<T> = I18nConfig<T>,
>(
  config: ConfigInput<T> & Input & Record<Exclude<keyof Input, keyof ConfigInput<T>>, never>,
): DefinedConfig<T, Input>;
// With an explicit locale type, TypeScript defaults Input instead of inferring it.
export function defineI18nConfig<const T extends Locales>(
  config: FormatterConfig<T, typeof mf1>,
): DefinedConfig<T, FormatterConfig<T, typeof mf1>>;
export function defineI18nConfig<const T extends Locales>(
  config: FormatterConfig<T, typeof mf2>,
): DefinedConfig<T, FormatterConfig<T, typeof mf2>>;
// Existing objects may carry application metadata. Infer only the known fields.
export function defineI18nConfig<
  const T extends Locales,
  const Input extends ConfigInput<T> = ConfigInput<T>,
>(config: ConfigInput<T> & Pick<Input, keyof Input & keyof ConfigInput<T>>): DefinedConfig<T, Input>;
export function defineI18nConfig<T extends Locales>(config: ConfigInput<T>) {
  const { interpolationFormat, ...settings } = config;
  return {
    ...settings,
    interpolationFormat: interpolationFormat ?? DEFAULT_INTERPOLATION_FORMAT,
    // 型から自動生成される型とヘルパー
    localeKeys: Object.keys(config.locales) as Array<keyof T>,
    isValidLocale: (locale: unknown): locale is keyof T =>
      typeof locale === "string" && Object.prototype.hasOwnProperty.call(config.locales, locale),
    getLocaleConfig: (locale: keyof T) => config.locales[locale],
  } as const;
}

// 型ヘルパー: 設定から Locale Union 型を抽出
export type ExtractLocales<T> = T extends ConfigInput<infer U> ? keyof U : never;

// 型ヘルパー: 設定からデフォルトLocaleを抽出
export type ExtractDefaultLocale<T> = T extends ConfigInput<infer _U> ? T["defaultLocale"] : never;

// 型ヘルパー: defineI18nConfig の戻り値から Locale Union 型を抽出
export type ExtractConfigLocales<T> =
  T extends ReturnType<typeof defineI18nConfig<infer U extends Record<string, LocaleConfig>>>
    ? keyof U
    : never;
