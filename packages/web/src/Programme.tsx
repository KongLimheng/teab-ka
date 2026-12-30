import { count, dateParts, formatDate, text } from "./content";
import { ProgrammeIcon } from "./icons";
import { Reveal } from "./Reveal";
import { type ProgrammeItem, useLang } from "./store";

const WIDTH = 320;
const ROW = { day: 84, item: 118 };
const X = { day: 160, right: 206, left: 114 };

/** The road from the row above down to this one. */
function Road({
  from,
  to,
  height,
}: {
  from: number;
  to: number;
  height: number;
}) {
  const bend = height * 0.55;
  const d = `M${from} 0C${from} ${bend} ${to} ${height - bend} ${to} ${height}`;
  return (
    <svg
      className="road"
      width={WIDTH}
      height={height}
      viewBox={`0 0 ${WIDTH} ${height}`}
      aria-hidden="true"
    >
      <path d={d} />
      <path d={d} />
      <path d={d} />
    </svg>
  );
}

export function Programme({ items }: { items: ProgrammeItem[] }) {
  const lang = useLang((s) => s.lang);
  const t = text[lang];

  // Days are worked out from the times, so they always match.
  const days: { date: string; at: string; items: ProgrammeItem[] }[] = [];
  for (const item of items) {
    const date = formatDate(item.at, "en");
    if (days.at(-1)?.date !== date) days.push({ date, at: item.at, items: [] });
    days.at(-1)?.items.push(item);
  }

  let x = X.day;
  let above = 40;
  let right = false;
  const road = (to: number, own: number) => {
    const part = <Road from={x} to={to} height={above / 2 + own / 2} />;
    x = to;
    above = own;
    return part;
  };

  return (
    <div className="programme">
      {days.map((day, i) => (
        <section key={day.date} aria-label={formatDate(day.at, lang)}>
          <Reveal className="day">
            {road(X.day, ROW.day)}
            <h3>
              {days.length > 1 &&
                (lang === "km"
                  ? `${t.dayLabel}${count(i + 1, lang)}៖ `
                  : `${t.dayLabel} ${i + 1}: `)}
              {formatDate(day.at, lang)}
            </h3>
          </Reveal>
          <ol>
            {day.items.map((item) => {
              right = !right;
              return (
                <Reveal
                  as="li"
                  key={`${item.at}${item.en}`}
                  className={right ? "right" : "left"}
                >
                  {road(right ? X.right : X.left, ROW.item)}
                  <ProgrammeIcon name={item.icon} />
                  <p>
                    <time dateTime={item.at}>
                      {dateParts(item.at, lang).time}
                    </time>
                    <br />
                    {item[lang]}
                  </p>
                </Reveal>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
