import { useEffect, useState } from "react";
import { text } from "./content";
import { useLang } from "./store";

const petals = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 9) % 100}%`,
  animationDelay: `${2.3 + ((i * 7) % 10) / 9}s`,
  rotate: `${i * 51}deg`,
}));

/** Ribbon-tied doors that cover the invitation until the guest taps. */
export function Gate({ onOpen }: { onOpen: () => void }) {
  const t = text[useLang((s) => s.lang)];
  const [state, setState] = useState<"closed" | "opening" | "gone">("closed");

  useEffect(() => {
    if (state !== "opening") return;
    // Matches the last animation in index.css.
    const id = setTimeout(() => setState("gone"), 4600);
    return () => clearTimeout(id);
  }, [state]);

  if (state === "gone") return null;
  return (
    <button
      type="button"
      className={`gate ${state}`}
      aria-label={`${t.invited}. ${t.open}`}
      aria-hidden={state === "opening"}
      disabled={state === "opening"}
      onClick={() => {
        setState("opening");
        onOpen();
      }}
    >
      <span className="stage" aria-hidden="true">
        <span className="glow" />
        <span className="leaf left">
          <img src="/art/door.webp" alt="" />
          <img className="corner" src="/art/corner.webp" alt="" />
        </span>
        <span className="leaf right">
          <img src="/art/door.webp" alt="" />
          <img className="corner" src="/art/corner.webp" alt="" />
        </span>
        <span className="ribbon left" />
        <span className="ribbon right" />
        <img className="bow" src="/art/bow.webp" alt="" />
        <span className="plaque">
          <span lang="km" className="title">
            {text.km.invited}
          </span>
          <span lang="en" className="title">
            {text.en.invited}
          </span>
        </span>
        <span className="plaque small">
          <span lang="km">{text.km.open}</span>
          <span lang="en">{text.en.open}</span>
        </span>
        {state === "opening" &&
          petals.map((style) => (
            <i key={style.rotate} className="petal" style={style} />
          ))}
      </span>
    </button>
  );
}
