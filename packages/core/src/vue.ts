import { computed, inject, shallowRef, type App, type InjectionKey, type Ref } from "vue";
import type { InterpolationFormat } from "./config";
import { getI18n, type Translator } from "./translator";
import type { Messages } from "./types";

export function createI18n<
  const M extends Messages,
  Format extends InterpolationFormat | undefined = undefined,
>({
  messages,
  locale: initialLocale,
  interpolationFormat,
}: {
  messages: M;
  locale: keyof M & string;
  interpolationFormat?: Format;
}) {
  function createState() {
    const locale: Ref<keyof M & string> = shallowRef(initialLocale);
    const translator = computed(() => getI18n(messages, locale.value, interpolationFormat));
    const m = computed(() => translator.value.m);
    const t: Translator<M[keyof M & string], Format>["t"] = (
      key: string,
      params?: Record<string, string | number>,
    ) => translator.value.t(key, params);

    return { locale, m, t };
  }

  const key: InjectionKey<ReturnType<typeof createState>> = Symbol("i18n-at");

  return {
    install(app: App) {
      // Each app (including each SSR request) owns its locale.
      app.provide(key, createState());
    },
    useI18n() {
      const state = inject(key);
      if (!state)
        throw new Error("Install the i18n-at plugin with app.use(i18n) before calling useI18n");
      return state;
    },
  };
}
