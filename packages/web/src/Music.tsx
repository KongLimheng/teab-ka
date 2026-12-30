import { useRef, useState } from "react";
import { text } from "./content";
import { useLang } from "./store";

export function Music() {
  const t = text[useLang((s) => s.lang)];
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  function toggle() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }

  return (
    <>
      {/* biome-ignore lint/a11y/useMediaCaption: instrumental background music */}
      <audio
        ref={audio}
        src="/music.mp3"
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="music"
        aria-label={playing ? t.pause : t.play}
        aria-pressed={playing}
        onClick={toggle}
      >
        {playing ? "❚❚" : "♫"}
      </button>
    </>
  );
}
