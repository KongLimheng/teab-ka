import { type FormEvent, useState } from "react";
import { text } from "./content";
import { useLang } from "./store";

export function Rsvp({ slug }: { slug: string }) {
  const t = text[useLang((s) => s.lang)];
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setStatus("sending");
    try {
      const res = await fetch(
        `/api/weddings/${encodeURIComponent(slug)}/rsvp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: data.get("name"),
            attending: data.get("attending") === "yes",
            guestCount: Number(data.get("guestCount")),
            message: data.get("message"),
          }),
        },
      );
      if (!res.ok) throw new Error(`RSVP failed: ${res.status}`);
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        {t.name}
        <input name="name" required maxLength={100} />
      </label>
      <label>
        {t.attending}
        <select name="attending">
          <option value="yes">{t.yes}</option>
          <option value="no">{t.no}</option>
        </select>
      </label>
      <label>
        {t.guests}
        <input
          name="guestCount"
          type="number"
          min={0}
          max={10}
          defaultValue={1}
          required
        />
      </label>
      <label>
        {t.message}
        <textarea name="message" rows={3} maxLength={1000} />
      </label>
      <button type="submit" disabled={status === "sending"}>
        {status === "sending" ? t.sending : t.send}
      </button>
      {status === "success" && <p role="status">{t.success}</p>}
      {status === "error" && <p role="alert">{t.error}</p>}
    </form>
  );
}
