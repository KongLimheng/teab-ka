import { useEffect } from "react";
import { Admin } from "./Admin";
import { text } from "./content";
import { Invitation } from "./Invitation";
import { useLang, useWedding } from "./store";

function PublicPage({ slug }: { slug: string }) {
  const t = text[useLang((s) => s.lang)];
  const { wedding, status, load } = useWedding();

  useEffect(() => {
    load(slug);
  }, [slug, load]);

  if (wedding?.slug === slug) return <Invitation wedding={wedding} />;
  return (
    <main>
      <section>
        <p role="status">
          {status === "loading"
            ? t.loading
            : status === "error"
              ? t.loadError
              : t.notFound}
        </p>
        {status === "error" && (
          <button type="button" onClick={() => load(slug)}>
            {t.retry}
          </button>
        )}
      </section>
    </main>
  );
}

export function App() {
  const { lang, toggle } = useLang();
  const t = text[lang];
  const path = window.location.pathname;
  const slug = path.match(/^\/w\/([a-z0-9-]+)\/?$/)?.[1];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.heroTitle;
  }, [lang, t]);

  return (
    <>
      <button type="button" className="lang" onClick={toggle}>
        {t.switchTo}
      </button>
      {/^\/admin\/?$/.test(path) ? (
        <Admin />
      ) : slug ? (
        <PublicPage slug={slug} />
      ) : (
        <main>
          <section>
            <p>{t.notFound}</p>
          </section>
        </main>
      )}
    </>
  );
}
