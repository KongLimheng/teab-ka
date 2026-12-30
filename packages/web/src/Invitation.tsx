import { type ReactNode, useEffect, useRef, useState } from "react";
import { Countdown } from "./Countdown";
import { saveCalendar } from "./calendar";
import { dateParts, formalKm, formatDate, text } from "./content";
import { Gate } from "./Gate";
import { Icon, Outfit } from "./icons";
import { Music } from "./Music";
import { Gallery, GiftQr } from "./Photos";
import { Programme } from "./Programme";
import { Reveal } from "./Reveal";
import { Rsvp } from "./Rsvp";
import { photoUrl, useLang, type Wedding } from "./store";

type Words = Exclude<keyof typeof text.en, "units">;

/** Section heading, with the other language underneath when `both` is set. */
function Title({ word, both }: { word: Words; both?: boolean }) {
  const lang = useLang((s) => s.lang);
  const other = lang === "km" ? "en" : "km";
  return (
    <Reveal className="heading">
      <h2 className="title">{text[lang][word]}</h2>
      {both && (
        <p className="title sub" lang={other}>
          {text[other][word]}
        </p>
      )}
    </Reveal>
  );
}

const Divider = () => <div className="divider" aria-hidden="true" />;

function Names({ wedding, as: Tag }: { wedding: Wedding; as: "h1" | "p" }) {
  const lang = useLang((s) => s.lang);
  return (
    <Tag className="names title">
      {lang === "km" ? wedding.groomKm : wedding.groomEn} <span>&amp;</span>{" "}
      {lang === "km" ? wedding.brideKm : wedding.brideEn}
    </Tag>
  );
}

function Parents({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];
  const km = lang === "km";
  const sides = [
    [t.groomParents, km ? wedding.groomParentsKm : wedding.groomParentsEn],
    [t.brideParents, km ? wedding.brideParentsKm : wedding.brideParentsEn],
  ].filter(([, names]) => names);
  if (!sides.length) return null;
  return (
    <Reveal className="parents">
      {sides.map(([label, names]) => (
        <div key={label}>
          <small>{label}</small>
          <p>{names}</p>
        </div>
      ))}
    </Reveal>
  );
}

function Welcome({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const { km, en } = text;
  return (
    <section className="welcome">
      <Parents wedding={wedding} />
      {lang === "km" && (
        <Reveal>
          <p className="title">{km.together}</p>
          <small>{formalKm.titles}</small>
          <p>{km.request}</p>
          <p className="title">{formalKm.occasion}</p>
          <small>{formalKm.children}</small>
        </Reveal>
      )}
      {lang === "km" && (
        <Reveal>
          <Names wedding={wedding} as="p" />
        </Reveal>
      )}
      <Divider />
      <Reveal>
        <div lang="en" className="english">
          <p>
            <em>{en.together}</em>
          </p>
          <p className="caps">
            {wedding.groomEn} &amp; {wedding.brideEn}
          </p>
          <p>{en.request}</p>
        </div>
      </Reveal>
    </section>
  );
}

function Envelope() {
  const t = text[useLang((s) => s.lang)];
  const [open, setOpen] = useState(false);
  return (
    <section>
      <Title word="forYou" />
      <Reveal>
        <button
          type="button"
          className={`envelope ${open ? "open" : ""}`}
          aria-expanded={open}
          aria-label={open ? t.invited : t.open}
          onClick={() => setOpen(!open)}
        >
          <img src="/art/envelope-back.webp" alt="" />
          <span className="note" aria-hidden="true">
            <span lang="km" className="title">
              {text.km.invited}
            </span>
            <span lang="en" className="title">
              {text.en.invited}
            </span>
          </span>
          <img src="/art/envelope-front.webp" alt="" />
          <span className="flap" aria-hidden="true">
            <img src="/art/envelope-flap.webp" alt="" />
            <i />
          </span>
        </button>
        <p className="hint" aria-hidden="true">
          {!open && (
            <>
              {text.km.open} · {text.en.open}
            </>
          )}
        </p>
      </Reveal>
    </section>
  );
}

function Portrait({
  label,
  name,
  photo,
}: {
  label: string;
  name: string;
  photo?: string;
}) {
  return (
    <figure className="portrait">
      <div>
        {photo ? (
          <img
            className="person"
            src={photoUrl(photo)}
            alt={`${label}: ${name}`}
            loading="lazy"
          />
        ) : (
          <span className="person title" aria-hidden="true">
            {[...new Intl.Segmenter().segment(name)][0]?.segment}
          </span>
        )}
        <img src="/art/arch.webp" alt="" />
      </div>
      <figcaption>
        <small>{label}</small>
        {name}
      </figcaption>
    </figure>
  );
}

function Details({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];
  const other = lang === "km" ? "en" : "km";
  const date = dateParts(wedding.startsAt, lang);
  const also = dateParts(wedding.startsAt, other);
  const venue = { km: wedding.venueKm, en: wedding.venueEn };
  const label = (word: "time" | "venue") => (
    <small>
      {t[word]} · <span lang={other}>{text[other][word]}</span>
    </small>
  );
  return (
    <section>
      <Title word="details" both />
      <Reveal className="details">
        <p>
          {date.weekday}
          <small lang={other}>{also.weekday}</small>
        </p>
        <p className="title date">{date.day}</p>
        <p>
          {date.month}
          <small lang={other}>{also.month}</small>
        </p>
        <Divider />
        <p>
          {label("time")}
          {date.time}
        </p>
        <Divider />
        <p>
          {label("venue")}
          <strong>{venue[lang]}</strong>
          <small lang={other}>{venue[other]}</small>
        </p>
        <div className="actions">
          {wedding.mapUrl && (
            <a
              className="pill solid"
              href={wedding.mapUrl}
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="pin" />
              {t.map}
            </a>
          )}
          <button
            type="button"
            className="pill"
            onClick={() => saveCalendar(wedding)}
          >
            <Icon name="calendar" />
            {t.calendar}
          </button>
        </div>
      </Reveal>
    </section>
  );
}

function Section({ children }: { children: ReactNode }) {
  return <section>{children}</section>;
}

/** Thin gold line at the top that shows how far the guest has read. */
function Progress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const update = () => {
      const page = document.documentElement;
      const total = page.scrollHeight - page.clientHeight;
      if (bar.current)
        bar.current.style.scale = `${total > 0 ? page.scrollTop / total : 0} 1`;
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return <div ref={bar} className="progress" aria-hidden="true" />;
}

const stars = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 41 + 7) % 100}%`,
  top: `${(i * 29 + 11) % 100}%`,
  animationDelay: `${-((i * 13) % 17) / 2}s`,
  scale: `${0.35 + ((i * 5) % 7) / 9}`,
}));

const Sparkles = () => (
  <div className="sparkles" aria-hidden="true">
    {stars.map((style) => (
      <i key={style.left} style={style} />
    ))}
  </div>
);

export function Invitation({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];
  const audio = useRef<HTMLAudioElement>(null);
  const [opened, setOpened] = useState(false);
  const photos = wedding.photos ?? [];
  const only = (kind: string) => photos.find((p) => p.kind === kind);
  const gallery = photos.filter((p) => p.kind === "gallery");
  const qr = only("qr");
  const date = dateParts(wedding.startsAt, lang);

  return (
    <>
      <Gate
        onOpen={() => {
          setOpened(true);
          // The tap lets the browser play sound. If it still refuses, the
          // guest can press the music button.
          audio.current?.play().catch(() => {});
        }}
      />
      <Sparkles />
      <Progress />
      <main className="invitation" inert={!opened}>
        <Music audio={audio} />
        <header className="hero">
          <div className="cover">
            <p className="title">{t.heroTitle}</p>
            <Names wedding={wedding} as="h1" />
            <Divider />
            <p>{formatDate(wedding.startsAt, lang)}</p>
            {lang === "km" && (
              <p lang="en" className="caps">
                {formatDate(wedding.startsAt, "en")
                  .split(" ")
                  .slice(1)
                  .join(" · ")}
              </p>
            )}
          </div>
          <span className="chevron" aria-hidden="true" />
        </header>

        <Welcome wedding={wedding} />
        <Envelope />

        <section className="pillars">
          <Title word="countdown" both />
          <Reveal>
            <p className="title weekday">{date.weekday}</p>
            <p className="title date">{date.day}</p>
            <p>{date.month}</p>
            <p className="gold">
              {lang === "km" && `${t.time} `}
              {date.time}
            </p>
          </Reveal>
          <Countdown at={wedding.startsAt} />
        </section>

        <Section>
          <Title word="couple" />
          <Reveal className="couple">
            <Portrait
              label={t.groomLabel}
              name={lang === "km" ? wedding.groomKm : wedding.groomEn}
              photo={only("groom")?.id}
            />
            <Portrait
              label={t.brideLabel}
              name={lang === "km" ? wedding.brideKm : wedding.brideEn}
              photo={only("bride")?.id}
            />
          </Reveal>
        </Section>

        {gallery.length > 0 && (
          <Section>
            <Title word="gallery" both />
            <Gallery photos={gallery} />
          </Section>
        )}

        {wedding.programme.length > 0 && (
          <Section>
            <Title word="programme" />
            <Programme items={wedding.programme} />
          </Section>
        )}

        <Details wedding={wedding} />

        {qr && (
          <Section>
            <Title word="gift" />
            <p className="gold">{t.qr}</p>
            <Divider />
            <GiftQr photo={qr} />
          </Section>
        )}

        <Section>
          <Title word="dress" both />
          <Reveal className="dress">
            {(["men", "women"] as const).map((who) => (
              <figure key={who}>
                <Outfit who={who} />
                <figcaption>
                  {t[who]}
                  {lang === "km" && (
                    <span lang="en" className="caps">
                      {text.en[who]}
                    </span>
                  )}
                </figcaption>
              </figure>
            ))}
          </Reveal>
          <p>{t.dressNote}</p>
        </Section>

        <Section>
          <Title word="rsvp" />
          <Reveal>
            <Rsvp slug={wedding.slug} />
          </Reveal>
        </Section>

        <footer>
          <div className="tied" aria-hidden="true">
            <img src="/art/bow.webp" alt="" />
          </div>
          <Title word="thanks" both />
          {wedding.contact && (
            <>
              <Divider />
              <p>
                {t.contactLabel}: {wedding.contact}
              </p>
            </>
          )}
        </footer>
      </main>
    </>
  );
}
