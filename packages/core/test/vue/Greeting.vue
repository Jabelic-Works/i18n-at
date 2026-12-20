<script setup lang="ts">
import { useI18n } from "./i18n";

const { t, m, locale } = useI18n();
</script>

<template>
  <h1>{{ t(m.title) }}</h1>
  <p>{{ t(m.welcome, { name: "Ada" }) }}</p>
  <button @click="locale = 'ja'">日本語</button>

  <!-- @vue-expect-error The welcome message requires a name. -->
  {{ t(m.welcome) }}
  <!-- @vue-expect-error The path requires the same name. -->
  {{ t("welcome") }}
  <!-- @vue-expect-error A misspelled interpolation key is invalid. -->
  {{ t(m.welcome, { nmae: "Ada" }) }}
  <!-- @vue-expect-error Only configured locales are valid. -->
  <button @click="locale = 'de'">Deutsch</button>
</template>
