# Vue

Use `i18n-at/vue` with Vue 3.5 or later. Each app owns its locale, so two apps can share a plugin and render different languages.

## createI18n

`createI18n({ messages, locale, interpolationFormat? })` returns a Vue plugin with a `useI18n` function. Choose an initial `locale` from the keys of `messages`. The default format is `"legacy"`. You can also pass a [string mode or imported formatter](./types#translationformat) as `interpolationFormat`.

```ts
// i18n.ts
import { defineMessages } from "i18n-at";
import { createI18n } from "i18n-at/vue";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "{name}さん、こんにちは！" },
});

export const i18n = createI18n({ messages, locale: "en" });
export const { useI18n } = i18n;
```

```ts
// main.ts
import { createApp } from "vue";
import App from "./App.vue";
import { i18n } from "./i18n";

createApp(App).use(i18n).mount("#app");
```

## useI18n

Call the installed plugin’s `useI18n()` in `setup()` or `<script setup>`. Calling it without installing that plugin throws an error.

| Property | In a script | In a template |
| --- | --- | --- |
| `locale` | Write `locale.value = "ja"` to switch languages | Vue unwraps the ref, so assign to `locale` |
| `m` | Read the computed message tree with `m.value.greeting` | Read `m.greeting` |
| `t` | Call `t(m.value.greeting, { name: "Ada" })` | Call `t(m.greeting, { name: "Ada" })` |

```vue
<!-- App.vue -->
<script setup lang="ts">
import { useI18n } from "./i18n";

const { locale, m, t } = useI18n();
</script>

<template>
  <p>{{ t(m.greeting, { name: "Ada" }) }}</p>
  <button @click="locale = locale === 'en' ? 'ja' : 'en'">
    {{ locale === 'en' ? '日本語' : 'English' }}
  </button>
</template>
```

For server rendering, install the plugin on each new app and select the request’s locale before rendering. See the [Nuxt example](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nuxt-app/README.md).
