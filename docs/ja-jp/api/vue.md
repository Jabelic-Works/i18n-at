# Vue

Vue 3.5 以降では `i18n-at/vue` を使えます。ロケールはアプリごとに独立しているので、同じプラグインを複数のアプリに登録しても、それぞれ別の言語で表示できます。

## createI18n

`createI18n({ messages, locale, interpolationFormat? })` は `useI18n` を持つ Vue プラグインを返します。初期値の `locale` は `messages` のキーから選びます。補間形式の既定値は `"legacy"` です。`interpolationFormat` には[組み込みの文字列形式やインポートしたフォーマッター](./types#translationformat)を指定できます。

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

`setup()` または `<script setup>` で、登録したプラグインの `useI18n()` を呼びます。プラグインが未登録の場合は例外が発生します。

| 戻り値 | スクリプト内 | テンプレート内 |
| --- | --- | --- |
| `locale` | `locale.value = "ja"` で言語を切り替える | Vue が ref を展開するので `locale` に直接代入する |
| `m` | 現在の言語のメッセージを `m.value.greeting` で取得する | `m.greeting` で取得する |
| `t` | `t(m.value.greeting, { name: "Ada" })` で翻訳する | `t(m.greeting, { name: "Ada" })` で翻訳する |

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

SSR ではリクエストごとに作成したアプリにプラグインを登録し、描画前にロケールを設定します。[Nuxt のサンプル](https://github.com/Jabelic-Works/i18n-at/blob/main/packages/examples/nuxt-app/README.md)も参照してください。
