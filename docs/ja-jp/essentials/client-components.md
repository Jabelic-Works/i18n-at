# クライアントコンポーネント

## 基本的な使用方法

操作を受け付けるコンポーネントの上位に [`I18nClientProvider`](/ja-jp/api/client-functions#i18nclientprovider) を配置します。Next.js ではレイアウトで Provider にロケールを渡します。コンポーネントのトップレベルで `useI18n` を呼び、イベントハンドラーの中で `t` を使えます。

```tsx
"use client";

import { useI18n } from "i18n-at/client";

const messages = {
  en: { label: "Save", feedback: "Saved" },
  ja: { label: "保存", feedback: "保存しました" },
} as const;

export function SaveButton() {
  const { t, m } = useI18n(messages);
  return <button onClick={() => alert(t(m.feedback))}>{t(m.label)}</button>;
}
```

## 現在のロケールの取得

[`useLocale`](/ja-jp/api/client-functions#uselocale) は `useI18n` と同じ Provider を参照します。Provider の `locale` を変更すると、表示するメッセージとその中に埋め込むロケールが一緒に変わります。

```tsx
"use client";

import { useI18n, useLocale } from "i18n-at/client";

const messages = {
  en: { currentLocale: "Current locale: {locale}" },
  ja: { currentLocale: "現在の言語は {locale} です" },
} as const;

export function LocaleDisplay() {
  const locale = useLocale();
  const { t, m } = useI18n(messages);
  return <p>{t(m.currentLocale, { locale })}</p>;
}
```

## パフォーマンスの考慮事項

### メッセージの分割

機能ごとに必要なメッセージだけをインポートします。`"use client"` をコンポーネントのファイルの先頭に置くと、別ファイルに分けたメッセージはサーバー側からも使えます。

```ts
// features/auth/messages.ts
import { defineMessages } from "i18n-at";

export const { messages: authMessages } = defineMessages({
  en: { login: "Login", logout: "Logout" },
  ja: { login: "ログイン", logout: "ログアウト" },
});
```

```tsx
// features/auth/LoginButton.tsx
"use client";

import { useI18n } from "i18n-at/client";
import { authMessages } from "./messages";

export default function LoginButton() {
  const { t, m } = useI18n(authMessages);
  return <button>{t(m.login)}</button>;
}
```
