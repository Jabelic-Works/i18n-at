# Message Format Syntax

<div v-pre>

## Variable Placeholders

The default `legacy` format uses `{name}`. Select `"intl"` for the `{$variableName}` syntax below.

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

### Brace Escaping

Use `"none"` to display a message such as `Use {$variable} for interpolation` verbatim. In `"legacy"` and `"intl"`, doubling the braces prevents interpolation and keeps both pairs of braces in the output. For example, the English `syntaxHelp` message below displays `Use {{$variable}} for interpolation`.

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

The “1” refers to the original MessageFormat syntax (MF1) described in the [ICU User Guide](https://unicode-org.github.io/icu/userguide/format_parse/messages/). i18n-at supports [a subset of MF1](#supported-syntax).

Use the optional `mf1` formatter for counts, rankings, named choices, numbers, dates and times. It requires a build that exports `i18n-at/mf1`. Versions through 0.5.0 do not include it.

```ts
import { defineMessages, getI18n } from "i18n-at";
import { mf1 } from "i18n-at/mf1";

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

const { t, m } = getI18n(messages, "en", mf1);
t(m.files, { count: 0 }); // "No files"
t(m.owner, { role: "guest", name: "Ada" }); // "Ada's files"
getI18n(messages, "ru", mf1).t("files", { count: 2 }); // "2 файла"
```

In React, use `useI18n(messages, mf1)` inside the locale provider. In Vue or Solid, pass `interpolationFormat: mf1` to `createI18n`. Pass the imported `mf1` object. The string `"mf1"` is a type error. Apps that use only the built-in formats skip the MF1 parser.

### Choosing a branch

- `select` matches a string exactly. `plural` selects a category for a count and `selectordinal` selects one for a rank. All three require an `other` branch as a fallback.
- In `{n, plural, offset:1 =0 {Nobody} one {You and one guest} other {You and # guests}}`, `=0` tests the original number. For `n: 4`, the category and `#` use 3. The same rules for exact matches and offsets apply to `selectordinal`.
- In a `plural` or `selectordinal` branch, `#` displays the adjusted number using the active locale. Inside a nested `select` it stays literal. The outer value resumes after the nested choice.
- Write `'{name}'` to display `{name}`, `'#'` for a literal hash in a count or rank, and `''` for one apostrophe. An apostrophe in `don't` stays literal.

### Showing a rank with selectordinal

In English, 21 items use the plural form, but 21st uses the same ending as 1st. The locale chooses the ordinal category and the message supplies the ending. Write `one {#st}` for `1st` and `21st`. The `other` branch covers `11th`, `12th` and `13th`.

```ts
const place = "{rank, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}";
t(place, { rank: 2 });  // "2nd"
t(place, { rank: 11 }); // "11th"
t(place, { rank: 21 }); // "21st"
```

Japanese uses `other` for every rank. For example, `{rank, selectordinal, other {第#位}}` with `rank: 2` displays `第2位` in Japanese.

### Formatting numbers

Use `{n}` when the value can be text or a number. Choose `{n, number}` to require a finite number. The locale controls grouping, decimal separators and percent signs.

```ts
t("{n, number}", { n: 1234.5 }); // "1,234.5"
t("{n, number, integer} kg", { n: 2.5 }); // "2 kg"
t("{rate, number, percent}", { rate: 0.25 }); // "25%"
```

Pass a ratio to `percent`. For example, 0.25 means one quarter. Number styles request `halfEven` rounding from `Intl.NumberFormat`. At a tie, `integer` rounds to the nearest even integer, so 2.5 becomes 2, 3.5 becomes 4 and −2.5 becomes −2. Runtimes that ignore `roundingMode` use their default rounding and may display 3 for 2.5.

### Displaying a currency

Use one `::currency/XXX` token with a three-letter currency code. The code determines the currency and its default fraction digits. The locale determines the separators and where the symbol appears. Changing the locale never converts the amount.

```ts
const dollars = "{price, number, ::currency/USD}";
t(dollars, { price: 1234 }); // "$1,234.00"
t("{price, number, ::currency/JPY}", { price: 1234 }); // "¥1,234"
```

The formatter accepts three ASCII letters and normalizes them to uppercase. It checks the shape of the code only. A missing code, a second token or the bare `{price, number, currency}` form raises `SyntaxError`.

### Dates, times and server rendering

Pass a Unix timestamp in **milliseconds** as a number. Both `date` and `time` accept `short`, `medium`, `long` and `full`. Omitting the style selects `medium`. The built-in `mf1` formatter always uses UTC. Choose a different time zone per formatter with `createMf1`.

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

Use the same timestamp, locale and time zone for server rendering and browser hydration. A formatter keeps its own zone, so different requests can render concurrently. Pass `date.getTime()` for a JavaScript `Date`. Text, non-finite values and timestamps outside the JavaScript date range raise `TypeError`. An invalid time zone raises `RangeError` when you create the formatter.

### Supported syntax

| Message | Behavior |
| --- | --- |
| `{name}` | Insert text or a localized number. |
| `{role, select, …}` | Choose by string. |
| `{n, plural, …}` or `{n, selectordinal, …}` | Choose by count or rank. |
| `{n, number}` or `{n, number, integer}` | Display a decimal or round to a whole number. |
| `{n, number, percent}` | Multiply a ratio by 100 and display a percentage. |
| `{n, number, ::percent}` | Display the value as a percentage at its original scale, with up to six fractional digits. |
| `{n, number, ::currency/USD}` | Display an amount in the specified currency. |
| `{at, date}` or `{at, time}` | Use `short`, `medium` (default), `long` or `full`. |
| `{at, date, ::yMMMd}` | Show a numeric year and day with a short month in local order. |
| `{at, time, ::Hm}` | Show hours (0–23) and minutes in the formatter's time zone. |

The `::` prefix introduces a skeleton. Choose `percent` for a ratio and `::percent` for a value already expressed in percent. Date and time skeletons use the same timestamp and zone as named styles.

```ts
t("{n, number, percent}", { n: 0.25 }); // "25%"
t("{n, number, ::percent}", { n: 0.25 }); // "0.25%"
t("{at, date, ::yMMMd} {at, time, ::Hm}", { at }); // "Dec 30, 2026 15:30"
```

Only the skeletons above are supported. Use one per argument. Combining tokens, adding fields such as seconds to `::Hm` or applying a time skeleton to a date raises `SyntaxError`.

### Arguments and migration

For literal messages and known paths, TypeScript requires the keys from all possible branches. Use finite numbers for `plural`, `selectordinal` and `number`, timestamps in milliseconds for `date` and `time`, strings for `select` and text or numbers for simple arguments. A count and a rank can share a numeric key. Using that key for a string selector as well makes its type `never`.

At runtime only selected branches read values. A missing key throws `Missing interpolation parameter: key`. Invalid values throw `TypeError`. Malformed or unsupported patterns throw `SyntaxError` even in unused branches. Nesting is limited to 64 choices.

Migrate one catalog at a time. Keep `legacy` (the default), `intl`, `double` or `none` for existing translators. Convert `{$name}` and <code v-pre>{{name}}</code> to `{name}` and quote literal braces before enabling ICU. i18n-at does not support `choice`, `spellout`, standalone `ordinal`, `duration` or custom patterns.

### Migrating from choice

For nonnegative whole counts, replace a deprecated `choice` pattern such as `{n, choice, 0#No files|1#One file|1<{n} files}` with exact matches in `plural`.

```ts
const fileCount = "{n, plural, =0 {No files} =1 {One file} other {# files}}";
t(fileCount, { n: 0 }); // "No files"
t(fileCount, { n: 1 }); // "One file"
t(fileCount, { n: 2 }); // "2 files"
```

For ranges such as “under 10” and “10 or more”, compute a category in the application and pass it to `select`. Plural categories follow the language's grammar and cannot express arbitrary thresholds.

## MessageFormat 2

[Unicode MessageFormat 2 (MF2)](https://messageformat.unicode.org/docs/quick-start/) uses `{$name}` for a variable and `{name}` for literal text. The existing `"intl"` mode keeps its simple substitution rules. To try MF2, use a build that exports `i18n-at/mf2` and install the optional engine with `npm install messageformat@^4.1.0`.

In this example, `.input` formats the count as a number. `.match` chooses the English plural category. The `*` variant covers all remaining values.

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

Pass `mf2` to `useI18n(messages, mf2)` in React or set `interpolationFormat: mf2` in Vue or Solid. Use the same formatter on the server and client.

- TypeScript requires the external inputs in all possible variants, including options such as `$digits` in `{$n :number minimumFractionDigits=$digits}`. A `.local` alias is computed inside the message. Use flat string or number values and consistent NFC spelling for names. The runtime normalizes Unicode names and TypeScript compares their exact spelling.
- The formatter preserves Unicode bidirectional isolation. Strings may contain invisible direction controls. To disable isolation explicitly, import `createMf2` from `i18n-at/mf2` and use `createMf2({ bidiIsolation: "none" })`.
- Text output supports `:string`, `:number`, `:integer`, `:percent`, `:currency` and `:offset`. Invalid syntax, markup, unknown functions and formatting errors throw. A missing path is parsed as a message. To display a leading dot, quote the pattern as <code v-pre>{{.missing}}</code>.
