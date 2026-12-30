import type { Wedding } from "./store";

const stamp = (ms: number) =>
  new Date(ms).toISOString().replace(/[-:]|\.\d+/g, "");

const escapeText = (value: string) =>
  value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A calendar file any phone can open. */
export function calendarFile(wedding: Wedding, now = Date.now()) {
  const start = Date.parse(wedding.startsAt);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//my-teab-ka//EN",
    "BEGIN:VEVENT",
    `UID:${wedding.slug}@my-teab-ka`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + 4 * 3_600_000)}`,
    `SUMMARY:${escapeText(`${wedding.groomEn} & ${wedding.brideEn}`)}`,
    `LOCATION:${escapeText(wedding.venueEn)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function saveCalendar(wedding: Wedding) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(wedding)], { type: "text/calendar" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${wedding.slug}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
