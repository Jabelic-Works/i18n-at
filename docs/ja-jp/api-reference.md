# API リファレンス

目的に合わせてインポート先を選びます。コアは単体で動作します。フレームワークや書式処理用のパッケージは、使うものだけを追加してください。

| インポート先 | 用途 | 主な API |
| --- | --- | --- |
| [`i18n-at`](/ja-jp/api/core-functions) | メッセージを定義し、ロケールを指定して翻訳する | `defineMessages`、`getI18n`、`at`、`defineI18nConfig` |
| [`i18n-at/server`](/ja-jp/api/server-functions) | リクエストごとにロケールを選ぶ | `i18n-at` と同じ |
| [`i18n-at/client`](/ja-jp/api/client-functions) | React の Provider からロケールを取得する | `I18nClientProvider`、`useI18n`、`useLocale`、`LocaleContext` |
| [`i18n-at/vue`](/ja-jp/api/vue) | Vue アプリ内でロケールを共有し、表示に反映する | `createI18n` |
| [`i18n-at/solid`](/ja-jp/api/solid) | Solid の Provider ごとにロケールを切り替える | `createI18n` |
| [`i18n-at/mf1`](/ja-jp/essentials/message-format-syntax#icu-messageformat-1) | ICU MessageFormat 1 を使う（0.6.0 から） | `mf1`、`createMf1` |
| [`i18n-at/mf2`](/ja-jp/essentials/message-format-syntax#messageformat-2) | MessageFormat 2 を使う（0.7.0 から、`messageformat@^4.1.0` が必要） | `mf2`、`createMf2` |

## 型と補間形式

[型定義](/ja-jp/api/types)では、ロケールやメッセージの型を取り出す方法を説明しています。`InterpolationFormat` は組み込みの 4 形式、`TranslationFormat` は MF1 と MF2 のフォーマッターも含む型です。

既定の `"legacy"` は `{name}` を置換します。`{$name}` を単純に置換する場合は `"intl"` を指定します。詳しくは[変数の補間](/ja-jp/essentials/interpolation)と[メッセージフォーマット](/ja-jp/essentials/message-format-syntax)を参照してください。
