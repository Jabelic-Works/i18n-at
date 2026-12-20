<script setup lang="ts">
import { createError, useHead, useRoute, useState } from "#imports";
import { isLocale, languages, useI18n } from "../i18n";

const requested = useRoute().params.locale;
if (!isLocale(requested)) {
  throw createError({ statusCode: 404, statusMessage: "Unknown locale" });
}

const { t, m, locale } = useI18n();
locale.value = requested;
const name = useState("name", () => "Developer");

useHead(() => ({
  title: `i18n-at · Nuxt · ${locale.value}`,
  htmlAttrs: { lang: locale.value },
}));
</script>

<template>
  <main>
    <header>
      <strong>i18n-at <span>×</span> Nuxt</strong>
      <nav :aria-label="t(m.language)">
        <NuxtLink v-for="(label, code) in languages" :key="code" :to="`/${code}`" :lang="code">
          {{ label }}
        </NuxtLink>
      </nav>
    </header>

    <section>
      <div class="postcard">
        <code>{{ locale }}</code>
        <h1 aria-live="polite">{{ t(m.welcome, { name: name.trim() || t(m.guest) }) }}</h1>
      </div>
      <div class="editor">
        <label for="name">{{ t(m.name) }}</label>
        <input id="name" v-model="name" :placeholder="t(m.guest)" maxlength="40" />
        <p>{{ t(m.hint) }}</p>
      </div>
    </section>
  </main>
</template>
