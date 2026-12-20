import { computed, inject, shallowRef } from "vue";
import type { App, ComputedRef, InjectionKey, Ref } from "vue";
import type { ConfigFormat, InterpolationFormat } from "./config";
import { getI18n } from "./translator";
import type { Messages, TranslateFn } from "./types";

export type { TranslateFn } from "./types";

type VueOptions<
  M extends Messages,
  Format extends InterpolationFormat | undefined = InterpolationFormat | undefined,
> = {
  messages: M;
  locale: keyof M & string;
} & (undefined extends Format ? { interpolationFormat?: Format } : { interpolationFormat: Format });

type VueI18n<M extends Messages, Input> = {
  install(app: App): void;
  useI18n(): {
    locale: Ref<keyof M & string>;
    m: ComputedRef<M[keyof M & string]>;
    t: TranslateFn<string, M[keyof M & string], ConfigFormat<Input>>;
  };
};

/** Creates a plugin for Vue 3.5 or later. */
export function createI18n<const M extends Messages, const Input extends VueOptions<M>>(
  options: VueOptions<M> & Input & Record<Exclude<keyof Input, keyof VueOptions<M>>, never>,
): VueI18n<M, Input>;
// Keep explicit type arguments and allow existing options objects with extra metadata.
export function createI18n<
  const M extends Messages,
  Format extends InterpolationFormat | undefined = undefined,
  const Input extends VueOptions<M> = VueOptions<M, Format>,
>(options: VueOptions<M> & Pick<Input, keyof Input & keyof VueOptions<M>>): VueI18n<M, Input>;
export function createI18n<M extends Messages>({
  messages,
  locale: initialLocale,
  interpolationFormat,
}: VueOptions<M>) {
  function createState() {
    const locale: Ref<keyof M & string> = shallowRef(initialLocale);
    const translator = computed(() => getI18n(messages, locale.value, interpolationFormat));
    const m = computed(() => translator.value.m);
    const t = (key: string, params?: Record<string, string | number>) =>
      translator.value.t(key, params);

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
