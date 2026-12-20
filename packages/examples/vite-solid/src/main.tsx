import { createEffect, createMemo, Errored, isPending, Loading } from "solid-js";
import { render } from "@solidjs/web";
import { I18nProvider, languages, useI18n, type Locale } from "./i18n";
import "./style.css";

async function loadPlace(locale: Locale) {
  // Simulate network latency so the pending state is visible on localhost.
  await new Promise((resolve) => setTimeout(resolve, 700));
  const response = await fetch(`${import.meta.env.BASE_URL}places/${locale}.txt`);
  // Vite can return index.html with status 200 for a missing file.
  const mediaType = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!response.ok || mediaType !== "text/plain") {
    throw new Error(`Could not load place for ${locale}`);
  }
  return (await response.text()).trim();
}

function Postcard() {
  const { locale, t, m } = useI18n();
  const selectedLocale = createMemo(locale);
  const place = createMemo(() => loadPlace(selectedLocale()));

  return (
    <Loading
      fallback={
        <>
          <div class="postcard" aria-hidden="true">
            <code>{locale()}</code>
            <div class="placeholder" />
          </div>
          <p role="status">{t(m().loading)}</p>
        </>
      }
    >
      <div class="postcard" aria-busy={isPending(place) ? "true" : "false"}>
        <code>{locale()}</code>
        <h1>{t(m().greeting, { place: place() })}</h1>
      </div>
      <p role="status">{isPending(place) ? t(m().updating) : t(m().hint)}</p>
    </Loading>
  );
}

function App() {
  const { t, m, locale, setLocale } = useI18n();
  createEffect(locale, (next) => {
    document.documentElement.lang = next;
  });

  return (
    <main>
      <header>
        <strong>
          i18n-at <span>×</span> Solid
        </strong>
        <nav aria-label={t(m().language)}>
          {languages.map(({ code, label }) => (
            <button
              lang={code}
              aria-pressed={locale() === code ? "true" : "false"}
              onClick={() => setLocale(code)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
      <section aria-live="polite">
        <Errored
          fallback={(_, reset) => (
            <p role="alert">
              {t(m().error)} <button onClick={reset}>{t(m().retry)}</button>
            </p>
          )}
        >
          <Postcard />
        </Errored>
      </section>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
render(
  () => (
    <I18nProvider>
      <App />
    </I18nProvider>
  ),
  root,
);
