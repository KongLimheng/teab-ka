import { useEffect, useState } from "react";
import { useAdmin } from "./adminStore";
import { adminText } from "./adminText";
import { count } from "./content";
import { type PhotoKind, photoUrl, useLang } from "./store";

const MAX_SIDE = 1600;

/** Phone photos are huge: shrink them here so pages stay quick. */
async function shrink(file: File): Promise<Blob | null> {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return null;
    // JPEG has no transparency, so clear areas become white, not black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    return await new Promise((done) => {
      canvas.toBlob(done, "image/jpeg", 0.86);
    });
  } catch {
    return null;
  }
}

const kinds: PhotoKind[] = ["groom", "bride", "gallery", "qr"];

export function PhotoManager({ weddingId }: { weddingId: number }) {
  const lang = useLang((s) => s.lang);
  const t = adminText[lang];
  const { photos, loadPhotos, addPhoto, removePhoto } = useAdmin();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadPhotos(weddingId);
  }, [weddingId, loadPhotos]);

  async function upload(kind: PhotoKind, files: File[]) {
    setBusy(true);
    for (const file of files) {
      const photo = await shrink(file);
      if (!photo) {
        useAdmin.setState({ error: "photo" });
        break;
      }
      if (!(await addPhoto(weddingId, kind, photo))) break;
    }
    setBusy(false);
  }

  return (
    <section className="photos" aria-busy={busy}>
      <h2>{t.photos}</h2>
      {!photos && <p role="status">{t.loading}</p>}
      {photos &&
        kinds.map((kind) => {
          const own = photos.filter((p) => p.kind === kind);
          return (
            <div key={kind}>
              <label>
                {t.photoKinds[kind]}
                <input
                  type="file"
                  accept="image/*"
                  multiple={kind === "gallery"}
                  disabled={busy}
                  onChange={(event) => {
                    const input = event.currentTarget;
                    upload(kind, [...(input.files ?? [])]).then(() => {
                      input.value = "";
                    });
                  }}
                />
              </label>
              <div className="thumbs">
                {own.map((photo, i) => {
                  const name = `${t.photoKinds[kind]} ${count(i + 1, lang)}`;
                  return (
                    <figure key={photo.id}>
                      <img src={photoUrl(photo.id)} alt={name} loading="lazy" />
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`${t.removeRow}: ${name}`}
                        onClick={() => removePhoto(photo.id)}
                      >
                        {t.removeRow}
                      </button>
                    </figure>
                  );
                })}
              </div>
            </div>
          );
        })}
      {busy && <p role="status">{t.uploading}</p>}
    </section>
  );
}
