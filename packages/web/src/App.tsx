import { type ReactNode, useEffect, useState } from "react";
import { Admin } from "./Admin";
import { Countdown } from "./Countdown";
import { formatDate, num, text } from "./content";
import { Music } from "./Music";
import { Rsvp } from "./Rsvp";
import { useLang, useWedding, type Wedding } from "./store";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Invitation({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];
  const groom = lang === "km" ? wedding.groomKm : wedding.groomEn;
  const bride = lang === "km" ? wedding.brideKm : wedding.brideEn;
  const venue = lang === "km" ? wedding.venueKm : wedding.venueEn;
  const date = formatDate(wedding.startsAt, lang);
  const [opened, setOpened] = useState(false);
  const [envelope, setEnvelope] = useState(false);

  return (
    <>
      <Music />
      {!opened && (
        <button type="button" className="gate" onClick={() => setOpened(true)}>
          <span className="bow">🎀</span>
          {t.open}
        </button>
      )}
      <main inert={!opened}>
        <header className="arch">
          <p>{t.heroTitle}</p>
          <h1>
            {groom} <span>&amp;</span> {bride}
          </h1>
          <p>{date}</p>
          <div className="art" role="img" aria-label={t.cover}>
            ❀
          </div>
        </header>

        <section>
          <p>{t.welcome}</p>
        </section>

        <Section title={t.forYou}>
          <button
            type="button"
            className="envelope"
            aria-expanded={envelope}
            onClick={() => setEnvelope(!envelope)}
          >
            {envelope ? t.invited : `✉ ${t.open}`}
          </button>
        </Section>

        <Section title={t.countdown}>
          <Countdown at={wedding.startsAt} />
        </Section>

        <Section title={t.couple}>
          <div className="pair">
            {[
              [t.groomLabel, groom],
              [t.brideLabel, bride],
            ].map(([label, name]) => (
              <figure key={label}>
                <div className="art arch" aria-hidden="true">
                  ❀
                </div>
                <figcaption>
                  {label}
                  <br />
                  {name}
                </figcaption>
              </figure>
            ))}
          </div>
        </Section>

        <Section title={t.gallery}>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="art photo"
              role="img"
              aria-label={`${t.photo} ${num(n, lang)}`}
            >
              {t.photo} {num(n, lang)}
            </div>
          ))}
        </Section>

        <Section title={t.programme}>
          <ol className="timeline">
            {t.schedule.map(([time, label]) => (
              <li key={time}>
                <strong>{time}</strong>
                <br />
                {label}
              </li>
            ))}
          </ol>
        </Section>

        <Section title={t.details}>
          <div className="card">
            <p>{date}</p>
            <p>{t.ceremony}</p>
            <p>{t.reception}</p>
            <p>{venue}</p>
            {wedding.mapUrl && (
              <a href={wedding.mapUrl} target="_blank" rel="noreferrer">
                {t.map}
              </a>
            )}
          </div>
        </Section>

        <Section title={t.gift}>
          <div className="art qr">{t.qr}</div>
        </Section>

        <Section title={t.dress}>
          <div className="pair">
            {[t.men, t.women].map((who) => (
              <figure key={who}>
                <div className="art" aria-hidden="true">
                  ♛
                </div>
                <figcaption>{who}</figcaption>
              </figure>
            ))}
          </div>
          <p>{t.dressNote}</p>
        </Section>

        <Section title={t.rsvp}>
          <Rsvp slug={wedding.slug} />
        </Section>

        <footer>
          <h2>{t.thanks}</h2>
          {wedding.contact && (
            <p>
              {t.contactLabel}: {wedding.contact}
            </p>
          )}
        </footer>
      </main>
    </>
  );
}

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
