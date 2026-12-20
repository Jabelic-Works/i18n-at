import {
  createComponent,
  createContext,
  createMemo,
  createSignal,
  useContext,
  type ContextProviderComponent,
  type ParentComponent,
} from "solid-js";
import type { InterpolationFormat } from "./config";
import { getI18n, type Translator } from "./translator";
import type { Messages } from "./types";

// Solid 1 exposes a Provider property. In Solid 2 the context itself is the provider.
function providerFor<T>(
  context: ContextProviderComponent<T> | { Provider: ContextProviderComponent<T> },
) {
  return "Provider" in context ? context.Provider : context;
}

export function createI18n<
  const M extends Messages,
  Format extends InterpolationFormat | undefined = undefined,
>({
  messages,
  locale: defaultLocale,
  interpolationFormat,
}: {
  messages: M;
  locale: keyof M & string;
  interpolationFormat?: Format;
}) {
  type Locale = keyof M & string;

  function createState(initialLocale: Locale) {
    const [selection, select] = createSignal<Locale>();
    const locale = () => selection() ?? initialLocale;
    function setLocale(next: Locale) {
      select(() => next);
    }
    const translator = createMemo(() => getI18n(messages, locale(), interpolationFormat));
    const m = () => translator().m;
    const t: Translator<M[Locale], Format>["t"] = (
      key: string,
      params?: Record<string, string | number>,
    ) => translator().t(key, params);

    return { locale, setLocale, m, t };
  }

  const context = createContext<ReturnType<typeof createState> | null>(null);
  const Provider = providerFor(context);
  const I18nProvider: ParentComponent<{ initialLocale?: Locale }> = (props) => {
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
