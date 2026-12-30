import { type FormEvent, useEffect, useState } from "react";
import { useAdmin } from "./adminStore";
import { adminText } from "./adminText";
import { formatDate, num } from "./content";
import { PhotoManager } from "./PhotoManager";
import { ProgrammeEditor, readProgramme } from "./ProgrammeEditor";
import { useLang, type Wedding, type WeddingInput } from "./store";
import { fromLocal, toLocal } from "./time";

const fields = [
  "slug",
  "groomKm",
  "groomEn",
  "brideKm",
  "brideEn",
  "startsAt",
  "venueKm",
  "venueEn",
  "mapUrl",
  "contact",
] as const;

const parentFields = [
  "groomParentsKm",
  "groomParentsEn",
  "brideParentsKm",
  "brideParentsEn",
] as const;

type View =
  | { name: "list" }
  | { name: "edit"; wedding?: Wedding }
  | { name: "replies"; wedding: Wedding };

function WeddingForm({
  wedding,
  done,
}: {
  wedding?: Wedding;
  done: (saved: Wedding) => void;
}) {
  const t = adminText[useLang((s) => s.lang)];
  const save = useAdmin((s) => s.save);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = Object.fromEntries(
      [...fields, ...parentFields].map((f) => [f, String(data.get(f))]),
    ) as Record<keyof WeddingInput, string>;
    setSaving(true);
    const saved = await save(
      {
        ...input,
        startsAt: fromLocal(input.startsAt),
        programme: readProgramme(data),
      },
      wedding?.id,
    );
    if (saved) done(saved);
    else setSaving(false);
  }

  return (
    <form onSubmit={submit}>
      {fields.map((field) => (
        <label key={field}>
          {t.fields[field]}
          <input
            name={field}
            type={
              field === "startsAt"
                ? "datetime-local"
                : field === "mapUrl"
                  ? "url"
                  : "text"
            }
            required={field !== "mapUrl" && field !== "contact"}
            pattern={field === "slug" ? "[a-z0-9]+(-[a-z0-9]+)*" : undefined}
            maxLength={field === "slug" ? 60 : field === "mapUrl" ? 500 : 200}
            defaultValue={
              wedding &&
              (field === "startsAt"
                ? toLocal(wedding.startsAt)
                : wedding[field])
            }
          />
        </label>
      ))}
      {parentFields.map((field) => (
        <label key={field}>
          {t.fields[field]}
          <textarea
            name={field}
            rows={2}
            maxLength={400}
            defaultValue={wedding?.[field]}
          />
        </label>
      ))}
      <ProgrammeEditor items={wedding?.programme ?? []} />
      {!wedding && <p>{t.photosLater}</p>}
      <button type="submit" disabled={saving}>
        {t.save}
      </button>
    </form>
  );
}

function DeleteWedding({ id, done }: { id: number; done: () => void }) {
  const t = adminText[useLang((s) => s.lang)];
  const remove = useAdmin((s) => s.remove);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function confirm() {
    setDeleting(true);
    if (await remove(id)) done();
    else setDeleting(false);
  }

  if (!confirming)
    return (
      <p>
        <button type="button" onClick={() => setConfirming(true)}>
          {t.remove}
        </button>
      </p>
    );
  return (
    <>
      <p>{t.confirmRemove}</p>
      <p>
        <button type="button" onClick={confirm} disabled={deleting}>
          {t.yesRemove}
        </button>{" "}
        <button type="button" onClick={() => setConfirming(false)}>
          {t.cancel}
        </button>
      </p>
    </>
  );
}

function Replies({ wedding }: { wedding: Wedding }) {
  const lang = useLang((s) => s.lang);
  const t = adminText[lang];
  const { replies, loadReplies } = useAdmin();

  useEffect(() => {
    loadReplies(wedding.id);
  }, [wedding.id, loadReplies]);

  if (!replies) return <p role="status">{t.loading}</p>;
  const guests = replies.reduce(
    (sum, r) => sum + (r.attending ? r.guestCount : 0),
    0,
  );
  return (
    <>
      <p>
        {t.totalGuests}: {num(guests, lang)}
      </p>
      {replies.length === 0 && <p>{t.noReplies}</p>}
      <ul className="rows">
        {replies.map((r) => (
          <li key={r.id} className="card">
            <strong>{r.name}</strong>
            <p>
              {r.attending
                ? `${t.coming} · ${num(r.guestCount, lang)}`
                : t.notComing}
            </p>
            {r.message && <p>{r.message}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Admin() {
  const lang = useLang((s) => s.lang);
  const t = adminText[lang];
  const { token, weddings, error, login, logout, load } = useAdmin();
  const [view, setView] = useState<View>({ name: "list" });

  useEffect(() => {
    if (token) load();
  }, [token, load]);

  function go(next: View) {
    useAdmin.setState({ error: null });
    setView(next);
  }

  return (
    <main className="admin">
      <section>
        <h1>{t.title}</h1>
        {error && <p role="alert">{t.errors[error]}</p>}
        {!token ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              login(String(data.get("token")));
            }}
          >
            <label>
              {t.password}
              <input name="token" type="password" required />
            </label>
            <button type="submit">{t.signIn}</button>
          </form>
        ) : view.name === "list" ? (
          <>
            <button type="button" onClick={() => go({ name: "edit" })}>
              {t.create}
            </button>{" "}
            <button type="button" onClick={logout}>
              {t.signOut}
            </button>
            {!weddings && !error && <p role="status">{t.loading}</p>}
            {weddings?.length === 0 && <p>{t.noWeddings}</p>}
            <ul className="rows">
              {weddings?.map((w) => (
                <li key={w.id} className="card">
                  <h2>
                    {lang === "km"
                      ? `${w.groomKm} & ${w.brideKm}`
                      : `${w.groomEn} & ${w.brideEn}`}
                  </h2>
                  <p>{formatDate(w.startsAt, lang)}</p>
                  <a href={`/w/${w.slug}`}>/w/{w.slug}</a>
                  <p>
                    <button
                      type="button"
                      onClick={() => go({ name: "edit", wedding: w })}
                    >
                      {t.edit}
                    </button>{" "}
                    <button
                      type="button"
                      onClick={() => go({ name: "replies", wedding: w })}
                    >
                      {t.replies}
                    </button>
                  </p>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p>
              <button type="button" onClick={() => go({ name: "list" })}>
                {t.back}
              </button>
            </p>
            {view.name === "edit" ? (
              <>
                <WeddingForm
                  key={view.wedding?.id ?? "new"}
                  wedding={view.wedding}
                  done={(saved) =>
                    // A new wedding stays open so its photos can be added.
                    go(
                      view.wedding
                        ? { name: "list" }
                        : { name: "edit", wedding: saved },
                    )
                  }
                />
                {view.wedding && <PhotoManager weddingId={view.wedding.id} />}
                {view.wedding && (
                  <DeleteWedding
                    id={view.wedding.id}
                    done={() => go({ name: "list" })}
                  />
                )}
              </>
            ) : (
              <Replies wedding={view.wedding} />
            )}
          </>
        )}
      </section>
    </main>
  );
}
