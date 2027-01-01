import type { mf1 } from "./mf1";

export type InterpolationFormat = "none" | "intl" | "legacy" | "double" | typeof mf1;
export const DEFAULT_INTERPOLATION_FORMAT = "legacy" satisfies InterpolationFormat;

export type ResolvedFormat<Format extends InterpolationFormat | undefined> =
  Format extends undefined
    ? typeof DEFAULT_INTERPOLATION_FORMAT
    : Format extends string
      ? Extract<InterpolationFormat, Format>
      : typeof mf1;

export interface LocaleConfig {
  name: string; // 表示名
}

export interface I18nConfig<TLocales extends Record<string, LocaleConfig>> {
  locales: TLocales;
  defaultLocale: keyof TLocales;
  fallbackLocale?: keyof TLocales;
  interpolationFormat?: InterpolationFormat;
}

export type ConfigFormat<Input> = Input extends {
  interpolationFormat?: InterpolationFormat | undefined;
}
  ? ResolvedFormat<Input["interpolationFormat"]>
  : typeof DEFAULT_INTERPOLATION_FORMAT;

type Locales = Record<string, LocaleConfig>;
type DefinedConfig<T extends Locales, Input extends I18nConfig<T>> = Omit<
  I18nConfig<T> & Input,
  "interpolationFormat"
> & {
  readonly interpolationFormat: ConfigFormat<Input>;
  readonly localeKeys: Array<keyof T>;
  readonly isValidLocale: (locale: unknown) => locale is keyof T;
  readonly getLocaleConfig: (locale: keyof T) => T[keyof T];
};

// Infer the complete input (including unions) without accepting unknown settings.
export function defineI18nConfig<
  const T extends Locales,
  const Input extends I18nConfig<T> = I18nConfig<T>,
>(
  config: I18nConfig<T> & Input & Record<Exclude<keyof Input, keyof I18nConfig<T>>, never>,
): DefinedConfig<T, Input>;
// Existing objects may carry application metadata. Infer only the known fields.
export function defineI18nConfig<
  const T extends Locales,
  const Input extends I18nConfig<T> = I18nConfig<T>,
>(config: I18nConfig<T> & Pick<Input, keyof Input & keyof I18nConfig<T>>): DefinedConfig<T, Input>;
export function defineI18nConfig<T extends Locales>(config: I18nConfig<T>) {
  const { interpolationFormat, ...settings } = config;
  return {
    ...settings,
    interpolationFormat: interpolationFormat ?? DEFAULT_INTERPOLATION_FORMAT,
    // 型から自動生成される型とヘルパー
    localeKeys: Object.keys(config.locales) as Array<keyof T>,
    isValidLocale: (locale: unknown): locale is keyof T =>
      typeof locale === "string" && locale in config.locales,
    getLocaleConfig: (locale: keyof T) => config.locales[locale],
  } as const;
}

// 型ヘルパー: 設定から Locale Union 型を抽出
export type ExtractLocales<T> = T extends I18nConfig<infer U> ? keyof U : never;

// 型ヘルパー: 設定からデフォルトLocaleを抽出
export type ExtractDefaultLocale<T> = T extends I18nConfig<infer _U> ? T["defaultLocale"] : never;

// 型ヘルパー: defineI18nConfig の戻り値から Locale Union 型を抽出
export type ExtractConfigLocales<T> =
  T extends ReturnType<typeof defineI18nConfig<infer U extends Record<string, LocaleConfig>>>
    ? keyof U
    : never;
