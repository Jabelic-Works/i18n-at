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

Use the optional `icu` formatter for cardinal plurals and named choices. It requires a build that exports `i18n-at/icu`. Versions through 0.5.0 do not include it.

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

In React, use `useI18n(messages, icu)` inside the locale provider. In Vue or Solid, pass `interpolationFormat: icu` to `createI18n`. Import `icu` where you create the translator so apps that use only the existing formats skip the parser.

### Choosing a branch

- `select` matches a string exactly. Both `select` and `plural` require `other` as the fallback. Branches can contain arguments and further choices.
- In `{n, plural, offset:1 =0 {Nobody} one {You and one guest} other {You and # guests}}`, `=0` tests the original number. For `n: 4`, the category and `#` use 3. The active locale determines cardinal rules and number formatting. A nested choice has its own scope for `#`.
- Write `'{name}'` to display `{name}`, `'#'` for a literal hash inside a plural, and `''` for one apostrophe. An apostrophe in `don't` stays literal.

### Arguments and migration

For literal messages and known paths, TypeScript requires the keys from all possible branches. Use finite numbers for plurals, strings for selectors and either for simple arguments. Within a message, give a `plural` and a `select` separate keys such as `count` and `role`. No value can be both a number and a string, so TypeScript infers `never` for a key used by both.

At runtime only selected branches read values. A missing key throws `Missing interpolation parameter: key`. Invalid values throw `TypeError`. Malformed or unsupported patterns throw `SyntaxError` even in unused branches. Nesting is limited to 64 choices.

Migrate one catalog at a time. Keep `legacy` (the default), `intl`, `double` or `none` for existing translators. Convert `{$name}` and <code v-pre>{{name}}</code> to `{name}` and quote literal braces before enabling ICU. This [MessageFormat 1 subset](https://unicode-org.github.io/icu/userguide/format_parse/messages/) excludes `selectordinal`, `choice`, explicit number, date and time styles, skeletons and MessageFormat 2.
