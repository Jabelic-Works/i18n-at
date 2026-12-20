import { defineNuxtPlugin } from "#app";
import { i18n } from "../i18n";

export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.use(i18n);
});
