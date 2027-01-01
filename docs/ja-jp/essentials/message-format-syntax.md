---
outline: [2, 3]
---

# メッセージフォーマット構文

「葵さん、ようこそ！」のように、文の一部に値を差し込むことを**補間**と呼びます。名前を差し込むだけなら、既定の `{name}` で十分です。件数に応じて「ファイルはありません」「1 件のファイル」と文ごと切り替えたいときは、[ICU MessageFormat 1](#icu-messageformat-1) を使えます。

## 変数プレースホルダー

`{name}` の `name` は、`t` の第2引数に渡すオブジェクトのキーです。翻訳者は言語ごとにプレースホルダーの位置を変えられます。

```ts
import { defineMessages, getI18n } from "i18n-at";

const { messages } = defineMessages({
  ja: { welcome: "{name}さん、ようこそ！" },
  en: { welcome: "Welcome, {name}!" },
});

const { t, m } = getI18n(messages, "ja");
t(m.welcome, { name: "葵" }); // "葵さん、ようこそ！"
getI18n(messages, "en").t("welcome", { name: "Aoi" }); // "Welcome, Aoi!"
```

既存の辞書を使う場合は、辞書の書き方に合わせて `getI18n` の第3引数を選びます。同じ `{ name: "葵" }` を渡しても、置き換える箇所は形式によって変わります。

| 第3引数 | 辞書の文言 | 表示結果 |
| --- | --- | --- |
| 省略または `"legacy"` | `{name}さん` | 葵さん |
| `"intl"` | `{$name}さん` | 葵さん |
| `"double"` | <code v-pre>{{name}}さん</code> | 葵さん |
| `"none"` | `{name}さん` | `{name}さん` |

`"intl"` の `$` は辞書側の記号です。呼び出し側のキーは `name` のままです。引数の補完や型チェックについては[変数の補間](./interpolation)も参照してください。

### ブレースのエスケープ

構文の説明などで波括弧をそのまま見せたいときは、`"none"` を指定できます。`"legacy"` や `"intl"` で波括弧を二重にすると、**出力にも二重のまま残ります**。

```ts
getI18n(messages, "ja", "none").t("例は {name} です"); // "例は {name} です"
getI18n(messages, "ja", "intl").t("例は {{$name}} です"); // "例は {{$name}} です"
```

## ICU MessageFormat 1

「1」はメッセージ記法の世代を表します。i18n-at は、[ICU 公式ガイド（英語）](https://unicode-org.github.io/icu/userguide/format_parse/messages/) で紹介されている MessageFormat 1（MF1）の[一部の機能](#対応している記法)に対応しています。

ファイル一覧の見出しを例に、同じ `count` から言語ごとに異なる文を作ってみましょう。日本語では 0 件のときだけ文を変え、英語ではさらに `file` と `files` を使い分けます。

::: info 対応バージョン
`i18n-at/mf1` を含むバージョンが必要です。0.5.0 以前には含まれていません。
:::

`i18n-at/mf1` からインポートした `mf1` を `getI18n` の第3引数に渡します。文字列の `"mf1"` を渡すと型エラーになります。従来の形式だけを使うアプリには MF1 のパーサーが入りません。

```ts
import { defineMessages, getI18n } from "i18n-at";
import { mf1 } from "i18n-at/mf1";

const { messages } = defineMessages({
  ja: {
    files: "{count, plural, =0 {ファイルはありません} other {# 件のファイル}}",
  },
  en: {
    files: "{count, plural, =0 {No files} one {# file} other {# files}}",
  },
  ru: {
    files: "{count, plural, one {# файл} few {# файла} many {# файлов} other {# файла}}",
  },
});

const ja = getI18n(messages, "ja", mf1);
const en = getI18n(messages, "en", mf1);

ja.t(ja.m.files, { count: 0 }); // "ファイルはありません"
en.t(en.m.files, { count: 1 }); // "1 file"
getI18n(messages, "ru", mf1).t("files", { count: 2 }); // "2 файла"
```

### 数に応じて切り替える plural {#分岐の選び方}

`{count, plural, …}` の `count` は受け取る引数の名前、`plural` は数に応じて文を選ぶ指示です。`one {# file}` のように、条件の後ろの波括弧に表示する文を書きます。

| `count` | 日本語 `ja` | 英語 `en` | ロシア語 `ru` |
| ---: | --- | --- | --- |
| 0 | ファイルはありません | No files | 0 файлов |
| 1 | 1 件のファイル | 1 file | 1 файл |
| 2 | 2 件のファイル | 2 files | 2 файла |
| 5 | 5 件のファイル | 5 files | 5 файлов |
| 21 | 21 件のファイル | 21 files | 21 файл |

1. **数値の完全一致**を先に調べます。`=0` を書くと、言語にかかわらず 0 のときだけその文が選ばれます。
2. 一致しなければ、現在のロケールの `Intl.PluralRules` で `one`、`few`、`many` などの区分を求めます。たとえば 21 は英語では `other`、ロシア語では `one` です。ちょうど 1 のときだけ特別な文を出すには `=1` を使います。
3. 該当する区分の文がなければ、必須の `other` を使います。日本語の区分は常に `other` なので、0 件を特別扱いするには `=0` が必要です。

`#` はそのロケールの表記で数値を表示します。たとえば `en.t("files", { count: 1200 })` は `"1,200 files"` になります。

### 文字列で切り替える select

`select` は大文字と小文字を区別して文字列を比較します。以下では `"me"` のときだけ「自分のファイル」と表示し、`"guest"` などの値はすべて `other` で受け取ります。

ここからは先ほどの `ja` と `en` を使い、書式を試すために文を直接 `t` に渡します。辞書に `owner` というキーで登録した場合は、同じ文を `ja.t(ja.m.owner, …)` で呼び出せます。

```ts
const owner = "{role, select, me {自分のファイル} other {{name}さんのファイル}}";

ja.t(owner, { role: "me", name: "葵" }); // "自分のファイル"
ja.t(owner, { role: "guest", name: "葵" }); // "葵さんのファイル"
```

<code v-pre>other {{name}さんのファイル}</code> の外側の波括弧は分岐の本文を囲み、内側の `{name}` が名前を差し込みます。`select` にも `other` が必須です。

### 順位に応じて語尾を変える selectordinal

英語で「21個」は `21 items` ですが、「21位」は `1st` と同じ語尾の `21st` です。順位には `selectordinal` を使います。ロケールが `one` や `two` などの区分を決め、各分岐に書いた `st` や `nd` が `#` の後ろに付きます。

```ts
const place = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}";
en.t(place, { rank: 2 });  // "2nd"
en.t(place, { rank: 11 }); // "11th"
en.t(place, { rank: 21 }); // "21st"

ja.t("{rank, selectordinal, other {第#位}}", { rank: 2 }); // "第2位"
```

英語の 11、12、13 は `other` に該当し、`11th`、`12th`、`13th` になります。日本語の順位はすべて `other` です。どの言語でも `other` は必須です。

### 分岐を入れ子にする

アップロードに成功したときだけ件数に応じて英語の単数形と複数形を切り替えるには、`select` の中に `plural` を書きます。

```ts
const upload = `{status, select,
  success {{name} uploaded {count, plural, one {# file} other {# files}}}
  other {Upload failed}
}`;

en.t(upload, { status: "success", name: "Aoi", count: 2 }); // "Aoi uploaded 2 files"
en.t(upload, { status: "failed", name: "Aoi", count: 0 }); // "Upload failed"
```

`#` が数値に置き換わるのは、すぐ外側の分岐が `plural` または `selectordinal` のときです。入れ子の `select` の中では `#` は文字のまま表示され、外側の分岐に戻ると元の数値を表示します。

### 自分を除いた人数を表示する offset

参加者の合計に自分が含まれているとします。「あなたと、ほかの3人」のように、自分を除いた人数を表示するには `offset:1` を指定します。

```ts
const attendees = `{total, plural, offset:1
  =0 {No attendees}
  =1 {Only you}
  one {You and one guest}
  other {You and # guests}
}`;

en.t(attendees, { total: 1 }); // "Only you"
en.t(attendees, { total: 2 }); // "You and one guest"
en.t(attendees, { total: 4 }); // "You and 3 guests"
```

`=0` と `=1` は元の合計と比較します。複数形の判定と `#` には、合計から 1 を引いた数を使います。合計が 2 人なら残りは 1 人なので `one` が選ばれます。

`selectordinal` でも同じ順序で判定します。たとえば先頭の主催者を順位から外すには、元の番号が 1 のときだけ `Host` と表示し、残りの人の番号から 1 を引きます。

```ts
const guest = "{n, selectordinal, offset:1 =1 {Host} one {#st} two {#nd} few {#rd} other {#th}}";
en.t(guest, { n: 1 }); // "Host"
en.t(guest, { n: 2 }); // "1st"
en.t(guest, { n: 3 }); // "2nd"
```

### 記号をそのまま表示する

ICU では、波括弧や `plural`・`selectordinal` の中の `#` を文字として表示するために、半角のアポストロフィで囲みます。

```ts
ja.t("名前は '{name}' で指定します"); // "名前は {name} で指定します"
ja.t("{n, plural, other {'#' は # に置き換わります}}", { n: 3 }); // "# は 3 に置き換わります"
en.t("Don't forget Tom''s files"); // "Don't forget Tom's files"
```

`don't` のように単語の途中にあるアポストロフィはそのまま残ります。`''` と2つ続けると1つになります。

### 数値の書式を指定する

文字列と数値のどちらも受け取るときは `{n}`、有限の数値だけを受け取るときは `{n, number}` を使います。桁区切り、小数点、パーセント記号はロケールに従います。

```ts
ja.t("{n, number}", { n: 1234.5 }); // "1,234.5"
ja.t("{n, number, integer} kg", { n: 2.5 }); // "2 kg"
ja.t("{rate, number, percent}", { rate: 0.25 }); // "25%"
```

`percent` には比率を渡します。たとえば 4 分の 1 は `0.25` です。数値書式は `Intl.NumberFormat` に `halfEven` を指定します。`integer` でちょうど中間の値を丸めると、近い偶数を選ぶため 2.5 は 2、3.5 は 4、−2.5 は −2 になります。`roundingMode` を無視する環境では既定の丸め方が使われ、2.5 が 3 になることがあります。

### 通貨コードを指定して金額を表示する

`::currency/XXX` の `XXX` に通貨コードを1つ指定します。通貨ごとに小数点以下の桁数が決まります。ロケールを切り替えると、区切り文字や通貨記号の位置は変わりますが、金額の換算は行いません。

```ts
const dollars = "{price, number, ::currency/USD}";
en.t(dollars, { price: 1234 }); // "$1,234.00"
en.t("{price, number, ::currency/JPY}", { price: 1234 }); // "¥1,234"
```

通貨コードは半角英字3文字を受け取り、大文字にそろえます。形式だけを検証し、通貨が実在するかは確認しません。コードが欠けている場合、複数の指定を並べた場合、`{price, number, currency}` のように通貨を省略した場合は `SyntaxError` になります。

### 日付・時刻とサーバーレンダリング

Unix 時刻を **ミリ秒単位の数値** で渡します。`date` と `time` には `short`、`medium`、`long`、`full` を指定でき、省略時は `medium` になります。`mf1` は常に UTC を使います。別のタイムゾーンで表示するときは `createMf1` で指定します。

```ts
import { getI18n } from "i18n-at";
import { createMf1, mf1 } from "i18n-at/mf1";

const events = { en: { day: "{at, date, long}" }, ja: { hour: "{at, time, short}" } } as const;
const at = Date.UTC(2026, 11, 30, 15, 30);
const tokyo = createMf1({ timeZone: "Asia/Tokyo" });
getI18n(events, "en", mf1).t("day", { at }); // "December 30, 2026"
getI18n(events, "en", tokyo).t("day", { at }); // "December 31, 2026"
getI18n(events, "ja", mf1).t("hour", { at }); // "15:30"
getI18n(events, "ja", tokyo).t("hour", { at }); // "0:30"
```

サーバーでの描画とブラウザでのハイドレーションには同じ時刻、ロケール、タイムゾーンを使います。設定はフォーマッターごとに独立し、同時に処理する別のリクエストには影響しません。`Date` オブジェクトは `date.getTime()` で数値に変換します。文字列、非有限値、JavaScript の日付範囲を超えた数値を渡すと `TypeError`、無効なタイムゾーンでフォーマッターを作ると `RangeError` が発生します。

### 対応している記法

| 記法 | 動作 |
| --- | --- |
| `{name}` | 文字列やロケールに合わせた数値を表示します。 |
| `{role, select, …}` | 文字列で分岐します。 |
| `{n, plural, …}`、`{n, selectordinal, …}` | 件数や順位で分岐します。 |
| `{n, number}`、`{n, number, integer}` | 数値を表示するか、整数に丸めて表示します。 |
| `{n, number, percent}` | 比率を100倍してパーセントで表示します。 |
| `{n, number, ::percent}` | 数値をそのままパーセントで表示します。小数点以下は最大6桁です。 |
| `{n, number, ::currency/USD}` | 指定した通貨で金額を表示します。 |
| `{at, date}`、`{at, time}` | `short`、`medium`（既定）、`long`、`full` を指定できます。 |
| `{at, date, ::yMMMd}` | 年と日を数値、月を短い形式で、ロケールに合わせた順序で表示します。 |
| `{at, time, ::Hm}` | 設定したタイムゾーンの時（0〜23）と分を表示します。 |

`::` で始まる書式をスケルトンと呼びます。比率を渡すときは `percent`、すでにパーセント単位の値を渡すときは `::percent` を使います。日付・時刻のスケルトンでも、先ほどと同じ Unix 時刻とタイムゾーンを使います。

```ts
ja.t("{n, number, percent}", { n: 0.25 }); // "25%"
ja.t("{n, number, ::percent}", { n: 0.25 }); // "0.25%"
ja.t("{at, date, ::yMMMd} {at, time, ::Hm}", { at }); // "2026年12月30日 15:30"
```

スケルトンは表にあるものを引数ごとに1つだけ使えます。複数の指定を組み合わせたり、`::Hm` に秒を加えたり、日付に時刻用のスケルトンを指定したりすると `SyntaxError` になります。

### 引数の型と実行時のエラー {#引数と移行方法}

TypeScript が文言を特定できる場合は、**どれか1つの分岐にしか登場しない引数も必須**です。先ほどの `upload` なら、失敗時にも `status`、`name`、`count` の3つを渡します。

- `select` の引数（`status`）には文字列を渡します。
- `plural` の引数（`count`）、`selectordinal` の引数（`rank`）、`number` には有限の数値を渡します。
- `date` と `time` にはミリ秒単位の Unix 時刻を数値で渡します。
- 単純な `{name}` には文字列または数値を渡せます。数値は現在のロケールに合わせて表示されます。

`plural` と `selectordinal` は同じ数値を共有できます。`select` には別の引数名を使います。数値と文字列の両方を満たす値はないため、同じ名前を使うと TypeScript はその引数の型を `never` と推論します。

実行時は選ばれた分岐の引数だけを読みます。たとえば JavaScript で `en.t(upload, { status: "failed" })` を呼ぶと、`name` や `count` を省略しても `"Upload failed"` と表示されます。

| 症状 | 原因と対処 |
| --- | --- |
| `Missing interpolation parameter: count` | 選ばれた分岐で `count` が必要です。キーの綴りと渡し忘れを確認します。 |
| `TypeError` | `plural` や `selectordinal` に `"2"`、`NaN`、`Infinity` などを渡すと発生します。有限の数値を渡してください。 |
| `SyntaxError` | `other` の書き忘れ、波括弧の不一致、未対応の書式などを確認します。選ばれない分岐も解析されます。入れ子の上限は64段です。 |

### 既存の辞書を ICU に移行する

既存の辞書は1つずつ移行できます。対象の辞書で `{$name}` や <code v-pre>{{name}}</code> を `{name}` に書き換え、文字として表示する波括弧を引用してから、翻訳関数を作る箇所で `mf1` を指定します。

| 利用環境 | ICU の指定方法 |
| --- | --- |
| JavaScript / TypeScript | `getI18n(messages, "ja", mf1)` |
| React | ロケールプロバイダーの内側で `useI18n(messages, mf1)` |
| Vue / Solid | `createI18n({ messages, locale: "ja", interpolationFormat: mf1 })` |

`choice`、`spellout`、単独で序数を整形する `ordinal`、`duration`、任意の書式パターンは未対応です。

### choice からの移行

件数が0以上の整数なら、非推奨の `choice` を使った `{n, choice, 0#No files|1#One file|1<{n} files}` は、`plural` の完全一致で書き換えられます。

```ts
const fileCount = "{n, plural, =0 {No files} =1 {One file} other {# files}}";
en.t(fileCount, { n: 0 }); // "No files"
en.t(fileCount, { n: 1 }); // "One file"
en.t(fileCount, { n: 2 }); // "2 files"
```

「10未満」「10以上」のように範囲で分ける場合は、アプリ側で区分を決め、`select` に渡します。`plural` のカテゴリは言語ごとの文法で決まるため、任意の境界値は指定できません。

## MessageFormat 2

[Unicode MessageFormat 2（MF2）](https://messageformat.unicode.org/docs/quick-start/) では、`{$name}` が変数、`{name}` が文字列です。既存の `"intl"` の置換規則は変わりません。MF2 を試すには、`i18n-at/mf2` を公開しているビルドを使い、`npm install messageformat@^4.1.0` で追加のパッケージをインストールします。

次の例では `.input` で件数を数値として扱い、`.match` で英語の複数形の規則に従って表示を選びます。`*` はほかの条件に当てはまらない場合に使います。

```ts
import { defineMessages, getI18n } from "i18n-at";
import { mf2 } from "i18n-at/mf2";

const { messages } = defineMessages({
  en: {
    files: `.input {$n :number}
.match $n
one {{One file}}
* {{{$n} files}}`,
  },
  ja: { files: "{$n :number} 件" },
});

const { t, m } = getI18n(messages, "en", mf2);
t(m.files, { n: 1 }); // "One file"
t("files", { n: 2 }); // "2 files"
getI18n(messages, "ja", mf2).t("files", { n: 2 }); // "2 件"
```

React では `useI18n(messages, mf2)`、Vue と Solid では `interpolationFormat: mf2` を指定します。サーバーとクライアントには同じフォーマッターを渡してください。

- TypeScript は全分岐で使う外部変数を要求します。`{$n :number minimumFractionDigits=$digits}` の `$digits` も対象です。`.local` の別名はメッセージ内で計算されます。値は文字列または数値で、キーはフラットに指定します。実行時は変数名を Unicode 正規化しますが、型では表記をそのまま比較するため、変数名は NFC にそろえてください。
- 右から左に読む言語と混在しても表示順を保てるよう、出力には不可視の方向制御文字が入ることがあります。明示的に無効にする場合は `i18n-at/mf2` から `createMf2` をインポートし、`createMf2({ bidiIsolation: "none" })` を使います。
- 文字列出力で使える関数は `:string`、`:number`、`:integer`、`:percent`、`:currency`、`:offset` です。構文エラー、マークアップ、未知の関数、書式変換の失敗は例外になります。未登録のパスもメッセージとして解析します。先頭のドットを表示するには <code v-pre>{{.missing}}</code> のようにパターンを囲みます。
