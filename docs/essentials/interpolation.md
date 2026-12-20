# Variable Interpolation

Both `getI18n` and `useI18n` infer parameter names from message literals and known dotted paths. For `"Hello, {name}!"`, your editor suggests `name` and TypeScript requires a string or number for it.

Missing values throw an error such as `Missing interpolation parameter: name` at runtime, including in JavaScript and for dynamic paths. Choose `"none"` to keep placeholders literal.

## Interpolation Examples

### User Information Display

```typescript
const { messages } = defineMessages({
  en: {
    userProfile: "Profile: {name} ({email})",
    lastLogin: "Last seen {timeAgo}",
  },
  ja: {
    userProfile: "プロフィール: {name} ({email})",
    lastLogin: "最終ログイン: {timeAgo}",
  },
});

// Implementation example
function UserProfile({ user }: { user: User }) {
  const { t, m } = useI18n(messages);

  return (
    <div>
      <h2>{t(m.userProfile, { name: user.name, email: user.email })}</h2>
      <p>{t(m.lastLogin, { timeAgo: formatTimeAgo(user.lastLoginAt) })}</p>
    </div>
  );
}
```

#### Type Safety Benefits

i18n-at leverages TypeScript's type system to ensure interpolation parameter safety:

```typescript
const { messages } = defineMessages({
  en: {
    orderTotal: "Total: {amount} ({itemCount} items)",
  },
});

const { t, m } = getI18n(messages, "en");

// ✅ Correct usage
t(m.orderTotal, { amount: "$99.99", itemCount: "3" });

// ❌ TypeScript error - missing required parameter
t(m.orderTotal, { amount: "$99.99" });

// ❌ TypeScript error - wrong parameter name
t(m.orderTotal, { total: "$99.99", count: "3" });
```
