import { useEffect, useState } from "react";
import { num, text } from "./content";
import { useLang } from "./store";

export function Countdown({ at }: { at: string }) {
  const lang = useLang((s) => s.lang);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, Math.floor((Date.parse(at) - now) / 1000));
  const values = [
    Math.floor(left / 86400),
    Math.floor(left / 3600) % 24,
    Math.floor(left / 60) % 60,
    left % 60,
  ];

  return (
    <dl className="countdown">
      {text[lang].units.map((unit, i) => (
        <div key={unit}>
          <dt>{unit}</dt>
          <dd>{num(values[i], lang)}</dd>
        </div>
      ))}
    </dl>
  );
}
