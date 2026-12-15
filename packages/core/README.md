# i18n-at

🌍 **Type-safe internationalization for React and Next.js with co-location and IDE code jumping**

[View i18n-at on npm](https://www.npmjs.com/package/i18n-at)

## ✨ Features

- 🏗️ **Co-location First** - Define messages right where they're used
- 🛡️ **100% Type-safe** - Full TypeScript support with strict typing
- 🔍 **IDE Code Jumping** - Jump directly to message definitions

## 🚀 Quick Start

### Installation

```bash
npm install i18n-at
```

### Basic Usage

```tsx
// Define messages right where you use them
import { defineMessages } from "i18n-at";
import { I18nClientProvider, useI18n } from "i18n-at/client";

const { messages } = defineMessages({
  en: {
    dashboard: {
      title: "Dashboard",
      welcome: "Welcome, {name}!",
    },
  },
  ja: {
    dashboard: {
      title: "ダッシュボード",
      welcome: "{name} さん、ようこそ！",
    },
  },
});

function Dashboard() {
  const { t, m } = useI18n(messages); // Type-safe & IDE jumping!

  return (
    <div>
      <h1>{t(m.dashboard.title)}</h1>
      <p>{t(m.dashboard.welcome, { name: "User" })}</p>
    </div>
  );
}

function App() {
  return (
    <I18nClientProvider locale="en">
      <Dashboard />
    </I18nClientProvider>
  );
}
```

## Examples

- [Vite + React](../examples/vite-react/README.md): client-rendered React with a language switcher
- [Next.js App Router](../examples/nextjs-app/README.md): server and client components

## 📖 Documentation

Read the guides in [English](https://i18n-at-docs.jabelic.workers.dev/) or [日本語](https://i18n-at-docs.jabelic.workers.dev/ja-jp/).

- [🚀 Quick Start Guide](https://i18n-at-docs.jabelic.workers.dev/essentials/getting-started) - Get started in minutes
- [📚 API Reference](https://i18n-at-docs.jabelic.workers.dev/api-reference) - Complete API documentation
- [🎯 Why i18n-at?](https://i18n-at-docs.jabelic.workers.dev/introduction/what-is-i18n-at) - Understanding the benefits
- [🏗️ Why Co-location Scales](https://i18n-at-docs.jabelic.workers.dev/introduction/why-co-location-scales) - Tradeoffs and why this model works in larger codebases
- [🔧 Advanced Usage](https://i18n-at-docs.jabelic.workers.dev/advanced-usage) - Advanced patterns and techniques

To edit the site, run `pnpm install --frozen-lockfile` and `pnpm docs:dev` from the repository root.
See the [documentation deployment guide](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md) for previews, Cloudflare setup and rollback.

## 🎯 Why This Library?

Unlike traditional i18n solutions that force you to manage translations in separate files, i18n-at lets you **define and use messages in the same place**:

### ✅ Our Co-location Benefits

- 🎯 **Easy Maintenance**: Messages live next to their usage
- 🔍 **IDE Code Jumping**: F12 jumps directly to message definitions
- 🛡️ **100% Type-safe**: Full TypeScript support
- 🧹 **Dead Code Detection**: Unused messages are easily spotted
- ⚡ **Faster Refactoring**: Change component? Messages move with it

## 🤝 Contributing

See the [Contributing Guide](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md) for documentation and [npm release instructions](https://github.com/jabelic-works/i18n-at/blob/main/CONTRIBUTING.md#releasing-i18n-at).

## 📄 License

MIT © Jabelic

---

**Made with ❤️ for type-safe internationalization**
