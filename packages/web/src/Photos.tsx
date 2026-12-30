import { useEffect, useRef, useState } from "react";
import { count, text } from "./content";
import { Reveal } from "./Reveal";
import { type Photo, photoUrl, useLang } from "./store";

/** Full-screen photos the guest can swipe through. */
export function Lightbox({
  photos,
  start,
  label,
  onClose,
}: {
  photos: Photo[];
  start: number;
  label: string;
  onClose: () => void;
}) {
  const lang = useLang((s) => s.lang);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    // Not closed on cleanup: that fires "close" late, and would shut the
    // dialog again when React runs this effect twice in development.
    if (!el.open) el.showModal();
    el.querySelectorAll("figure")[start]?.scrollIntoView?.();
  }, [start]);

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={label}
      onClose={onClose}
    >
      {/* Closing the dialog itself gives focus back to the photo tapped. */}
      <button
        type="button"
        className="close"
        onClick={() => dialog.current?.close()}
      >
        <span className="hidden">{text[lang].close}</span>
        <span aria-hidden="true">✕</span>
      </button>
      <div className="slides">
        {photos.map((photo, i) => (
          <figure key={photo.id}>
            <img
              src={photoUrl(photo.id)}
              alt={photos.length > 1 ? `${label} ${count(i + 1, lang)}` : label}
              loading={Math.abs(i - start) > 1 ? "lazy" : undefined}
            />
            {photos.length > 1 && (
              <figcaption>
                {count(i + 1, lang)} / {count(photos.length, lang)}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </dialog>
  );
}

// One wide photo with a bow, then a tilted pair, like pages of an album.
const PREVIEW = 6;

export function Gallery({ photos }: { photos: Photo[] }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <div className="album">
        {photos.slice(0, PREVIEW).map((photo, i) => {
          const wide = i % 3 === 0;
          return (
            <Reveal
              key={photo.id}
              className={`snap ${["wide", "one", "two"][i % 3]}`}
            >
              <button type="button" onClick={() => setOpen(i)}>
                <img
                  src={photoUrl(photo.id)}
                  alt={`${t.photo} ${count(i + 1, lang)}`}
                  loading="lazy"
                />
              </button>
              {wide ? (
                <img className="tie" src="/art/bow.webp" alt="" />
              ) : (
                <>
                  <img className="mount" src="/art/mount.webp" alt="" />
                  <img className="mount flip" src="/art/mount.webp" alt="" />
                </>
              )}
              <span className="badge" aria-hidden="true">
                {count(i + 1, lang)}
              </span>
            </Reveal>
          );
        })}
      </div>
      {photos.length > PREVIEW && (
        <button type="button" className="pill" onClick={() => setOpen(0)}>
          {t.allPhotos} ({count(photos.length, lang)})
        </button>
      )}
      {open !== null && (
        <Lightbox
          photos={photos}
          start={open}
          label={t.photo}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

export function GiftQr({ photo }: { photo: Photo }) {
  const t = text[useLang((s) => s.lang)];
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className="qr" onClick={() => setOpen(true)}>
        <img className="tie" src="/art/bow.webp" alt="" />
        <img src={photoUrl(photo.id)} alt={t.qr} loading="lazy" />
        <small>{t.qrHint}</small>
      </button>
      {open && (
        <Lightbox
          photos={[photo]}
          start={0}
          label={t.qr}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
