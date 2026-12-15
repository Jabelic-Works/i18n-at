import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "i18n-at-docs",
    compatibilityDate: "2026-12-08",
    workersDev: true,
    previewUrls: true,
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
});
