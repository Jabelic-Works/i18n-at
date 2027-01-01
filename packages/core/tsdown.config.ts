import { defineConfig, type UserConfig } from "tsdown";

const shared = {
  format: ["esm", "cjs"],
  dts: {
    sourcemap: false,
  },
  deps: {
    neverBundle: ["react", "react/jsx-runtime"],
  },
  fixedExtension: false,
  outDir: "dist",
  sourcemap: false,
  target: "es2020",
  treeshake: true,
} satisfies UserConfig;

export default defineConfig([
  {
    ...shared,
    entry: { index: "src/index.ts", mf1: "src/mf1.ts" },
    clean: true,
    minify: true,
  },
  {
    ...shared,
    entry: { mf2: "src/mf2.ts" },
    deps: { neverBundle: [/^messageformat(?:\/|$)/] },
    clean: false,
    minify: true,
  },
  {
    ...shared,
    entry: { vue: "src/vue.ts" },
    clean: false,
    minify: true,
  },
  {
    ...shared,
    entry: { client: "src/client-only.ts" },
    clean: false,
    minify: false,
    banner: { js: '"use client";' },
  },
  {
    ...shared,
    entry: { solid: "src/solid.ts" },
    clean: false,
    minify: true,
  },
]);
