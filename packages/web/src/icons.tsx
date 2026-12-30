import type { ProgrammeItem } from "./store";

const shapes: Record<ProgrammeItem["icon"], string> = {
  rings:
    "M18 15a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM30 15a9 9 0 1 0 0 18a9 9 0 0 0 0-18z",
  bowl: "M12 16h24c1 7-2 13-8 15h-8c-6-2-9-8-8-15zM19 31l-3 6h16l-3-6M14 12h20v4H14z",
  betel:
    "M11 24h26c0 7-4 11-9 12h-8c-5-1-9-5-9-12zM12 24c1-7 6-10 12-10s11 3 12 10M24 14v-3M22 10a2 2 0 1 0 4 0a2 2 0 0 0-4 0M18 36l-2 3M30 36l2 3",
  meal: "M10 32h28M8 35h32M12 32c0-9 5-15 12-15s12 6 12 15M24 17v-3M22 13a2 2 0 1 0 4 0a2 2 0 0 0-4 0",
  fruit:
    "M10 27h28M13 27c1 5 5 7 11 7s10-2 11-7M20 34l-2 5h12l-2-5M14 26c-1-4 2-7 5-6c-1-4 3-7 5-7s6 3 5 7c3-1 6 2 5 6M24 13v-3M19 20l2 6M29 20l-2 6",
  scissors:
    "M14 10l16 22M34 10L18 32M30 32a4 4 0 1 0 5 5a4 4 0 0 0-5-5M18 32a4 4 0 1 1-5 5a4 4 0 0 1 5-5",
};

export function ProgrammeIcon({ name }: { name: ProgrammeItem["icon"] }) {
  return (
    <svg className="medal" viewBox="0 0 48 48" aria-hidden="true">
      <path d={shapes[name]} />
    </svg>
  );
}

const small = {
  pin: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5z",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v5M15 3v5M9 14h2M13 14h2M9 17h2",
};

export function Icon({ name }: { name: keyof typeof small }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={small[name]} />
    </svg>
  );
}

/** Formal Khmer dress: jacket and chong kben, or sabai and sampot. */
export function Outfit({ who }: { who: "men" | "women" }) {
  return (
    <svg className="outfit" viewBox="0 0 120 330" aria-hidden="true">
      <defs>
        <linearGradient id={`${who}-silk`} x1="0" x2="1">
          <stop offset="0" stopColor="#a5664a" />
          <stop offset=".35" stopColor="#e8b595" />
          <stop offset=".6" stopColor="#d3936f" />
          <stop offset="1" stopColor="#8f563d" />
        </linearGradient>
        <linearGradient id={`${who}-cloth`} x1="0" x2="1">
          <stop offset="0" stopColor="#b9a58a" />
          <stop offset=".35" stopColor="#fbf3e2" />
          <stop offset=".7" stopColor="#eadcc4" />
          <stop offset="1" stopColor="#a8937a" />
        </linearGradient>
        <linearGradient id={`${who}-skin`} x1="0" x2="1">
          <stop offset="0" stopColor="#cdb49b" />
          <stop offset=".45" stopColor="#f3e2cf" />
          <stop offset="1" stopColor="#b99c82" />
        </linearGradient>
      </defs>
      {who === "men" ? (
        <>
          <g fill={`url(#men-skin)`}>
            <path d="M53 40h14v16H53z" />
            <path d="M46 24c0-13 6-19 14-19s14 6 14 19-7 21-14 21-14-8-14-21z" />
            <path d="M43 252l3 48h10l2-46zM77 252l-3 48H64l-2-46z" />
            <path d="M24 158c-3 8-1 15 4 18l5-4-1-15zM96 158c3 8 1 15-4 18l-5-4 1-15z" />
          </g>
          <path
            d="M45 24c-2-15 6-22 16-22s17 7 14 22c-1-8-4-11-9-12-8 1-17 0-21 12z"
            fill="#6d5741"
          />
          <path
            d="M36 160c-9 28-10 62 2 86 8 10 18 10 21 0l1-30 1 30c3 10 13 10 21 0 12-24 11-58 2-86z"
            fill="url(#men-silk)"
          />
          <path
            d="M44 176c-5 24-5 44 0 66M76 176c5 24 5 44 0 66M52 176c-2 20-1 40 3 58M68 176c2 20 1 40-3 58M60 170v50"
            className="fold"
          />
          <path
            d="M50 50c-14 4-24 8-27 18-4 24-6 60-5 92l14 2 4-44v50h48v-50l4 44 14-2c1-32-1-68-5-92-3-10-13-14-27-18l-10 6z"
            fill="url(#men-cloth)"
          />
          <path
            d="M36 118c1-16 0-28-3-38M84 118c-1-16 0-28 3-38M60 56v112M42 100h12M66 100h12M42 136h12M66 136h12"
            className="fold"
          />
          <path d="M50 49l10 8 10-8v9l-10 6-10-6z" fill="#d9c6a8" />
          {[72, 88, 104, 120, 136, 152].map((y) => (
            <circle key={y} cx="60" cy={y} r="2.2" fill="#c39a3a" />
          ))}
          <path
            d="M44 298h13l1 16c-6 4-14 4-18 0zM76 298H63l-1 16c6 4 14 4 18 0z"
            fill="#8f563d"
          />
        </>
      ) : (
        <>
          <g fill="url(#women-skin)">
            <path d="M54 44h12v16H54z" />
            <path d="M47 28c0-12 6-17 13-17s13 5 13 17-6 20-13 20-13-8-13-20z" />
            <path d="M44 62c-10 2-15 8-16 20-2 20 0 34 8 48l14 8 4-8-12-10c-3-10-2-22 1-32zM76 62c10 2 15 8 16 20 2 20 0 34-8 48l-14 8-4-8 12-10c3-10 2-22-1-32z" />
            <path d="M44 60c10-4 22-4 32 0v26H44z" />
            <path d="M46 300h12v14H46zM62 300h12v14H62z" />
          </g>
          <path
            d="M46 30c-4-18 4-27 14-27s18 9 14 27c-2-9-6-13-14-14-8 1-12 5-14 14z"
            fill="#6d5741"
          />
          <circle cx="71" cy="8" r="7" fill="#6d5741" />
          <path
            d="M40 134c-7 40-9 110-4 168h48c5-58 3-128-4-168z"
            fill="url(#women-silk)"
          />
          <path
            d="M60 140c-4 50-4 110-1 160M66 140c1 50 2 110 1 160M50 142c-6 50-7 110-5 158M74 142c5 50 6 110 5 158"
            className="fold"
          />
          <path d="M36 288h48v7H36zM40 134h40v8H40z" fill="#c39a3a" />
          <path d="M43 78h34l3 58H40z" fill="url(#women-silk)" />
          <path
            d="M42 60c8 22 22 46 38 62l2-24C72 88 62 74 56 58zM38 62c-10 40-14 110-10 190l12-6c-2-66 2-130 10-176z"
            fill="url(#women-cloth)"
          />
          <path
            d="M48 62c8 20 20 40 33 52M34 90c-5 50-6 100-3 156"
            className="fold"
          />
          <path
            d="M48 58c6 8 18 8 24 0"
            fill="none"
            stroke="#c39a3a"
            strokeWidth="2.5"
          />
          <path
            d="M45 312h14l1 8c-6 3-12 3-16 0zM61 312h14l1 8c-5 3-11 3-16 0z"
            fill="#c39a3a"
          />
        </>
      )}
    </svg>
  );
}
