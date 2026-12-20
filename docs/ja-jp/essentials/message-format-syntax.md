# メッセージフォーマット構文

<div v-pre>

## 変数プレースホルダー

既定の `legacy` では `{name}` を使います。次の `{$variableName}` 構文を使う場合は `"intl"` を選びます。

```typescript
const { messages } = defineMessages({
  en: {
    welcome: "Welcome, {$name}!",
    notification: "You have {$count} new messages",
  },
  ja: {
    welcome: "{$name}さん、ようこそ！",
    notification: "新しいメッセージが{$count}件あります",
  },
});
```

### ブレースのエスケープ

実際のブレース文字を出力に表示する必要がある場合は、ブレースを二重にします：

```typescript
const { messages } = defineMessages({
  en: {
    syntaxHelp: "Use {{$variable}} for interpolation",
    jsObject: "const obj = {{ key: value }};",
    cssRule: "body {{ margin: 0; }}",
  },
  ja: {
    syntaxHelp: "補間には{{$variable}}を使用してください",
    jsObject: "const obj = {{ key: value }};",
    cssRule: "body {{ margin: 0; }}",
  },
});
```

</div>

## ICU MessageFormat 1

個数や文字列に応じて訳文を切り替えるには、`i18n-at/icu` を含むビルドで `icu` を指定します。0.5.0 以前のバージョンには含まれていません。

```ts
import { defineMessages, getI18n } from "i18n-at";
import { icu } from "i18n-at/icu";

const { messages } = defineMessages({
  en: {
    files: "{count, plural, =0 {No files} one {# file} other {# files}}",
    owner: "{role, select, me {Mine} other {{name}'s files}}",
  },
  ru: {
    files: "{count, plural, one {# файл} few {# файла} many {# файлов} other {# файла}}",
    owner: "{role, select, me {Мои файлы} other {Файлы {name}}}",
  },
});

const { t, m } = getI18n(messages, "en", icu);
t(m.files, { count: 0 }); // "No files"
t(m.owner, { role: "guest", name: "Ada" }); // "Ada's files"
getI18n(messages, "ru", icu).t("files", { count: 2 }); // "2 файла"
```

React ではプロバイダーの内側で `useI18n(messages, icu)` を呼びます。Vue と Solid では `createI18n` に `interpolationFormat: icu` を渡します。翻訳関数を作る側で `icu` をインポートするため、従来の形式だけを使うアプリにはパーサーが入りません。

### 分岐の選び方

- `select` は文字列の完全一致で分岐します。`select` と `plural` には、一致する分岐がないときのために `other` が必須です。分岐の中でも引数や別の分岐を使えます。
- `{n, plural, offset:1 =0 {Nobody} one {You and one guest} other {You and # guests}}` の `=0` は元の数値と比較します。`n: 4` のとき、複数形の判定と `#` には 1 を引いた 3 を使います。判定と数値の表示は現在のロケールに従います。`#` は直近の分岐が `plural` の場合に置換されます。
- `'{name}'` は `{name}`、複数形の中の `'#'` は `#`、`''` は単一のアポストロフィとして表示されます。`don't` のアポストロフィはそのまま残ります。

### 引数と移行方法

メッセージのリテラルや既知のパスを渡す場合、TypeScript はすべての分岐で使うキーを要求します。`plural` は有限の数値、`select` は文字列、単純な引数はそのどちらも使えます。実行時は選択した分岐の引数だけを読みます。不足すると `Missing interpolation parameter: key`、型が不正なら `TypeError` が発生します。構文の誤りや未対応の書式は、選ばれない分岐でも `SyntaxError` になります。入れ子の上限は64段です。

既存の翻訳関数では `legacy`（既定）、`intl`、`double`、`none` を維持し、辞書ごとに移行できます。`{$name}` や `{{name}}` を `{name}` に置き換え、表示用の波括弧を引用してから ICU を有効にしてください。[MessageFormat 1](https://unicode-org.github.io/icu/userguide/format_parse/messages/) のうち、`selectordinal`、`choice`、数値・日付・時刻の明示的な書式やスケルトンは未対応です。MessageFormat 2 も対象外です。
