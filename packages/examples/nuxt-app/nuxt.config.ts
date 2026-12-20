import { defineNuxtConfig } from "nuxt/config";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  devtools: { enabled: false },
  css: ["~/assets/main.css"],
  routeRules: { "/": { redirect: "/en-US" } },
});
