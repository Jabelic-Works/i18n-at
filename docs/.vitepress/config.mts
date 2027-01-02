import { defineConfig } from "vitepress";

const repositoryUrl = "https://github.com/jabelic-works/i18n-at";
const hostname = "https://i18n-at-docs.jabelic.workers.dev";

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "i18n-at",
  description:
    "Type-safe i18n for TypeScript with co-located messages and IDE navigation. Works standalone or with React, Vue, and Solid.",
  cleanUrls: true,

  locales: {
    root: {
      label: "English",
      lang: "en-US",
      title: "i18n-at",
      themeConfig: {
        // These Japanese pages have different paths or headings, so omit the English hash.
        i18nRouting(_, route) {
          const guides: Record<string, string> = {
            "quick-start.md": "essentials/getting-started",
            "api-reference.md": "api-reference",
            "why-this-library.md": "introduction/what-is-i18n-at",
            "advanced-usage.md": "advanced/typescript-support",
          };
          const source = route.data.relativePath;
          if (guides[source]) return `/ja-jp/${guides[source]}${route.query}`;
          const path = source.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "");
          return `/ja-jp/${path}${route.query}${route.hash}`;
        },
        nav: [
          { text: "Home", link: "/" },
          { text: "Guide", link: "/essentials/getting-started" },
          { text: "ICU MessageFormat", link: "/essentials/message-format-syntax#icu-messageformat-1" },
          { text: "MF2", link: "/essentials/message-format-syntax#messageformat-2" },
          { text: "API", link: "/api-reference" },
        ],
        editLink: {
          pattern: `${repositoryUrl}/edit/main/docs/:path`,
          text: "Edit this page on GitHub",
        },
      },
    },
    "ja-jp": {
      label: "日本語",
      lang: "ja-JP",
      title: "i18n-at",
      description: "フレームワークに依存せず、TypeScript の型補完を使える国際化ライブラリ",
      link: "/ja-jp/",
      themeConfig: {
        nav: [
          { text: "ホーム", link: "/ja-jp/" },
          { text: "ガイド", link: "/ja-jp/essentials/getting-started" },
          { text: "ICU MessageFormat", link: "/ja-jp/essentials/message-format-syntax#icu-messageformat-1" },
          { text: "MF2", link: "/ja-jp/essentials/message-format-syntax#messageformat-2" },
          { text: "API", link: "/ja-jp/api-reference" },
        ],
        editLink: {
          pattern: `${repositoryUrl}/edit/main/docs/:path`,
          text: "GitHubでこのページを編集",
        },
      },
    },
  },
  head: [
    ["meta", { name: "theme-color", content: "#646cff" }],
    ["meta", { name: "og:type", content: "website" }],
    ["meta", { name: "og:locale", content: "en" }],
    ["meta", { name: "og:site_name", content: "i18n-at" }],
  ],
  sitemap: { hostname },
  transformHead({ pageData }) {
    if (pageData.isNotFound) return;
    const path = pageData.relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, "");
    return [["link", { rel: "canonical", href: `${hostname}/${path}` }]];
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    sidebar: {
      "/": [
        {
          text: "Introduction",
          items: [
            { text: "What is i18n-at?", link: "/introduction/what-is-i18n-at" },
            {
              text: "Why Co-location Scales",
              link: "/introduction/why-co-location-scales",
            },
            { text: "Installation", link: "/introduction/installation" },
          ],
        },
        {
          text: "Essentials",
          items: [
            { text: "Getting Started", link: "/essentials/getting-started" },
            { text: "Configuration", link: "/essentials/configuration" },
            {
              text: "Message Format Syntax",
              link: "/essentials/message-format-syntax",
            },
            {
              text: "Variable Interpolation",
              link: "/essentials/interpolation",
            },
            {
              text: "Server Components",
              link: "/essentials/server-components",
            },
            {
              text: "Client Components",
              link: "/essentials/client-components",
            },
          ],
        },
        // {
        //   text: "Advanced",
        //   items: [
        //     {
        //       text: "TypeScript Support",
        //       link: "/advanced/typescript-support",
        //     },
        //     {
        //       text: "Component Patterns",
        //       link: "/advanced/component-patterns",
        //     },
        //     { text: "Lazy Loading", link: "/advanced/lazy-loading" },
        //     {
        //       text: "Performance Optimization",
        //       link: "/advanced/optimization",
        //     },
        //   ],
        // },
        {
          text: "API Reference",
          items: [
            { text: "Overview", link: "/api-reference" },
            { text: "Core Functions", link: "/api/core-functions" },
            { text: "Server Functions", link: "/api/server-functions" },
            { text: "React", link: "/api/client-functions" },
            { text: "Vue", link: "/api/vue" },
            { text: "Solid", link: "/api/solid" },
            { text: "Type Definitions", link: "/api/types" },
          ],
        },
      ],
      "/ja-jp/": [
        {
          text: "はじめに",
          items: [
            {
              text: "i18n-atとは？",
              link: "/ja-jp/introduction/what-is-i18n-at",
            },
            {
              text: "コロケーションがスケールする理由",
              link: "/ja-jp/introduction/why-co-location-scales",
            },
            { text: "インストール", link: "/ja-jp/introduction/installation" },
          ],
        },
        {
          text: "基本機能",
          items: [
            {
              text: "スタートガイド",
              link: "/ja-jp/essentials/getting-started",
            },
            { text: "設定", link: "/ja-jp/essentials/configuration" },
            {
              text: "メッセージフォーマット",
              link: "/ja-jp/essentials/message-format-syntax",
            },
            { text: "変数の補間", link: "/ja-jp/essentials/interpolation" },
            {
              text: "サーバーコンポーネント",
              link: "/ja-jp/essentials/server-components",
            },
            {
              text: "クライアントコンポーネント",
              link: "/ja-jp/essentials/client-components",
            },
          ],
        },
        // {
        //   text: "高度な使い方",
        //   items: [
        //     {
        //       text: "TypeScript サポート",
        //       link: "/ja-jp/advanced/typescript-support",
        //     },
        //     {
        //       text: "コンポーネントパターン",
        //       link: "/ja-jp/advanced/component-patterns",
        //     },
        //     { text: "遅延読み込み", link: "/ja-jp/advanced/lazy-loading" },
        //     {
        //       text: "パフォーマンス最適化",
        //       link: "/ja-jp/advanced/optimization",
        //     },
        //   ],
        // },
        {
          text: "API リファレンス",
          items: [
            { text: "概要", link: "/ja-jp/api-reference" },
            { text: "コア関数", link: "/ja-jp/api/core-functions" },
            { text: "サーバー関数", link: "/ja-jp/api/server-functions" },
            { text: "React", link: "/ja-jp/api/client-functions" },
            { text: "Vue", link: "/ja-jp/api/vue" },
            { text: "Solid", link: "/ja-jp/api/solid" },
            { text: "型定義", link: "/ja-jp/api/types" },
          ],
        },
      ],
    },

    socialLinks: [{ icon: "github", link: repositoryUrl }],

    footer: {
      message: "Released under the MIT License.",
      copyright: "Copyright © 2025 Jabelic",
    },

    search: {
      provider: "local",
    },
  },
});
