import { createComponent, createContext, createSignal, useContext } from "solid-js";
import type { ContextProviderComponent } from "solid-js";
import type { AdapterOptions, KnownOptions, StrictOptions } from "./adapter-options";
import type { ConfigFormat, InterpolationFormat } from "./config";
import { getI18n } from "./translator";
import type { Messages, TranslateFn } from "./types";

export type { TranslateFn } from "./types";

// Keep the ESM type resolution explicit even in the bundled CommonJS declaration.
type SolidProvider<Locale extends string> = import("solid-js", {
  with: { "resolution-mode": "import" },
}).ParentComponent<{ initialLocale?: Locale | undefined }>;

type SolidI18n<M extends Messages, Input> = {
  I18nProvider: SolidProvider<keyof M & string>;
  useI18n(): {
    locale: () => keyof M & string;
    setLocale: (next: keyof M & string) => void;
    m: () => M[keyof M & string];
    t: TranslateFn<string, M[keyof M & string], ConfigFormat<Input>>;
  };
};

// Solid 1 exposes a Provider property. In Solid 2 the context itself is the provider.
function providerFor<T>(
  context: ContextProviderComponent<T> | { Provider: ContextProviderComponent<T> },
) {
  return "Provider" in context ? context.Provider : context;
}

/** Creates a provider and hook for Solid 1.9 or 2. */
export function createI18n<const M extends Messages, const Input extends AdapterOptions<M>>(
  options: StrictOptions<M, Input>,
): SolidI18n<M, Input>;
export function createI18n<
  const M extends Messages,
  Format extends InterpolationFormat | undefined = undefined,
  const Input extends AdapterOptions<M> = AdapterOptions<M, Format>,
>(options: KnownOptions<M, Input>): SolidI18n<M, Input>;
export function createI18n<M extends Messages>({
  messages,
  locale: defaultLocale,
  interpolationFormat,
}: AdapterOptions<M>) {
  type Locale = keyof M & string;

  function createState(initialLocale: Locale) {
    const [selection, select] = createSignal<Locale>();
    const locale = () => selection() ?? initialLocale;
    function setLocale(next: Locale) {
      select(() => next);
    }
    // Solid 1 evaluates server memos only once, even if the locale changes during SSR.
    const translator = () => getI18n(messages, locale(), interpolationFormat);
    const m = () => translator().m;
    const t = (key: string, params?: Record<string, string | number>) =>
      translator().t(key, params);

    return { locale, setLocale, m, t };
  }

  const context = createContext<ReturnType<typeof createState> | null>(null);
  const Provider = providerFor(context);
  const I18nProvider: SolidProvider<Locale> = (props) => {
    const value = createState(props.initialLocale ?? defaultLocale);
    return createComponent(Provider, {
      value,
      get children() {
        return props.children;
      },
    });
  };

  function useI18n() {
    const state = useContext(context);
    if (!state) throw new Error("useI18n must be used inside I18nProvider");
    return state;
  }

  return { I18nProvider, useI18n };
}
