# i18n-at

フレームワークに依存せず、TypeScript の型補完を使える国際化ライブラリ

## 特徴

**🏆 型安全性**
TypeScript がロケールとメッセージのプロパティをチェックします。

**📍 コロケーション**
コンポーネントと翻訳メッセージを同じ場所に配置

**🚀 IDE サポート**
翻訳メッセージへのコードジャンプ機能

**⚡ 高性能**
サーバーサイドレンダリングと静的サイト生成に最適化

## クイックスタート

```bash
npm install i18n-at
```

## サンプルコード

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  en: { greeting: "Hello, {name}!" },
  ja: { greeting: "こんにちは、{name}さん！" },
});

const { t, m } = getI18n(messages, "ja");
t(m.greeting, { name: "Ada" }); // "こんにちは、Adaさん！"
```

## なぜ i18n-at を選ぶのか？

従来の i18n ソリューションとは異なり、i18n-at は：

- 翻訳メッセージとコンポーネントの**コロケーション**を実現
- TypeScript による**完全な型安全性**
- IDE での**メッセージ定義へのジャンプ**機能
- Next.js App Router に**完全対応**

[スタートガイドを読む →](/ja-jp/essentials/getting-started)
