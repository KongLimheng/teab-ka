import { useRef, useState } from "react";
import { adminText } from "./adminText";
import {
  type ProgrammeItem,
  programmeIcons,
  useLang,
  type WeddingInput,
} from "./store";
import { fromLocal, toLocal } from "./time";

type Row = ProgrammeItem & { key: number };

// The usual Khmer two-day order: [days before the wedding, time, ...].
const typical: [number, string, string, string, ProgrammeItem["icon"]][] = [
  [1, "14:45", "ក្រុងពាលី", "Blessing of the ground", "rings"],
  [1, "16:30", "សូត្រមន្ត", "Monks' blessing", "bowl"],
  [1, "19:15", "ពិធីជាវខាន់ស្លា", "Betel ceremony", "betel"],
  [1, "19:30", "អាហារល្ងាច", "Dinner", "meal"],
  [0, "07:15", "រៀបចំហែជំនូន", "Groom's procession", "fruit"],
  [0, "08:00", "រាប់ផ្លែឈើ", "Counting of the gifts", "rings"],
  [0, "09:15", "ពិសាស្លា", "Sharing of betel", "betel"],
  [0, "10:00", "កាត់សក់", "Hair cutting", "scissors"],
  [0, "11:15", "ផ្ទឹម", "Pairing ceremony", "rings"],
  [0, "12:00", "អាហារថ្ងៃត្រង់", "Lunch", "meal"],
  [0, "17:00", "អាហារពេលល្ងាច", "Reception dinner", "meal"],
];

const DAY = 86_400_000;

export function typicalProgramme(startsAt: string): ProgrammeItem[] {
  const day = Date.parse(fromLocal(`${startsAt.slice(0, 10)}T00:00`));
  return typical.map(([before, time, km, en, icon]) => {
    const [h, m] = time.split(":").map(Number);
    const at = day - before * DAY + (h * 60 + m) * 60_000;
    return { at: new Date(at).toISOString(), km, en, icon };
  });
}

/** Reads the programme rows back out of the submitted form. */
export function readProgramme(data: FormData): WeddingInput["programme"] {
  const at = data.getAll("programmeAt");
  const km = data.getAll("programmeKm");
  const en = data.getAll("programmeEn");
  const icon = data.getAll("programmeIcon");
  return at.map((value, i) => ({
    at: fromLocal(String(value)),
    km: String(km[i]),
    en: String(en[i]),
    icon: String(icon[i]) as ProgrammeItem["icon"],
  }));
}

export function ProgrammeEditor({ items }: { items: ProgrammeItem[] }) {
  const t = adminText[useLang((s) => s.lang)];
  const next = useRef(items.length);
  const [rows, setRows] = useState<Row[]>(() =>
    items.map((item, key) => ({ ...item, key })),
  );

  const startsAt = (button: HTMLButtonElement) => {
    const input = button.form?.elements.namedItem("startsAt");
    if (!(input instanceof HTMLInputElement)) return "";
    if (!input.value) input.reportValidity();
    return input.value;
  };
  const add = (more: ProgrammeItem[]) =>
    setRows((old) => [
      ...old,
      ...more.map((item) => ({ ...item, key: next.current++ })),
    ]);

  return (
    <fieldset>
      <legend>{t.programme}</legend>
      {rows.map((row) => (
        <fieldset key={row.key} className="card">
          <label>
            {t.programmeAt}
            <input
              name="programmeAt"
              type="datetime-local"
              required
              defaultValue={toLocal(row.at)}
            />
          </label>
          <label>
            {t.programmeKm}
            <input
              name="programmeKm"
              required
              maxLength={200}
              defaultValue={row.km}
            />
          </label>
          <label>
            {t.programmeEn}
            <input
              name="programmeEn"
              required
              maxLength={200}
              defaultValue={row.en}
            />
          </label>
          <label>
            {t.programmeIcon}
            <select name="programmeIcon" defaultValue={row.icon}>
              {programmeIcons.map((icon) => (
                <option key={icon} value={icon}>
                  {t.icons[icon]}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => setRows(rows.filter((r) => r !== row))}
          >
            {t.removeRow}
          </button>
        </fieldset>
      ))}
      {rows.length === 0 && (
        <button
          type="button"
          onClick={(event) => {
            const at = startsAt(event.currentTarget);
            if (at) add(typicalProgramme(at));
          }}
        >
          {t.addTypical}
        </button>
      )}
      <button
        type="button"
        disabled={rows.length >= 40}
        onClick={(event) => {
          const at = startsAt(event.currentTarget);
          if (at) add([{ at: fromLocal(at), km: "", en: "", icon: "rings" }]);
        }}
      >
        {t.addRow}
      </button>
    </fieldset>
  );
}
