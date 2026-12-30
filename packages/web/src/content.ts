import type { Lang } from "./store";

// Names, parents, date, venue, programme and photos come from the wedding
// record. Only the shared wording lives here.

const digits = (value: string, lang: Lang) =>
  lang === "en" ? value : value.replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[Number(d)]);

export const num = (value: number, lang: Lang) =>
  digits(String(value).padStart(2, "0"), lang);

export const count = (value: number, lang: Lang) => digits(String(value), lang);

const kmDays = ["អាទិត្យ", "ចន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
const kmMonths = [
  "មករា",
  "កុម្ភៈ",
  "មីនា",
  "មេសា",
  "ឧសភា",
  "មិថុនា",
  "កក្កដា",
  "សីហា",
  "កញ្ញា",
  "តុលា",
  "វិច្ឆិកា",
  "ធ្នូ",
];

function kmPeriod(hour: number) {
  if (hour < 12) return "ព្រឹក";
  if (hour < 13) return "ថ្ងៃត្រង់";
  if (hour < 17) return "រសៀល";
  return hour < 19 ? "ល្ងាច" : "យប់";
}

/** Date pieces in Cambodia time (UTC+7, no daylight saving). */
export function dateParts(iso: string, lang: Lang) {
  const d = new Date(Date.parse(iso) + 7 * 3_600_000);
  const en = (options: Intl.DateTimeFormatOptions) =>
    d.toLocaleString("en-GB", { ...options, timeZone: "UTC" });
  const hour = d.getUTCHours();
  const clock = `${hour % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  const day = digits(String(d.getUTCDate()), lang);
  const year = digits(String(d.getUTCFullYear()), lang);
  if (lang === "en")
    return {
      weekday: en({ weekday: "long" }),
      day,
      month: `${en({ month: "long" })} ${year}`,
      time: `${clock} ${hour < 12 ? "AM" : "PM"}`,
    };
  return {
    weekday: `ថ្ងៃ${kmDays[d.getUTCDay()]}`,
    day,
    month: `ខែ${kmMonths[d.getUTCMonth()]} ឆ្នាំ${year}`,
    time: `${digits(clock, lang)} ${kmPeriod(hour)}`,
  };
}

export function formatDate(iso: string, lang: Lang) {
  const { weekday, day, month } = dateParts(iso, lang);
  return `${weekday} ${lang === "km" ? "ទី" : ""}${day} ${month}`;
}

const en = {
  switchTo: "ខ្មែរ",
  open: "Tap to open",
  heroTitle: "Our Wedding",
  groomParents: "Groom's parents",
  brideParents: "Bride's parents",
  together: "Together with their families,",
  request: "request the honour of your presence at their wedding.",
  forYou: "For you",
  invited: "You're invited",
  countdown: "Countdown",
  units: ["Days", "Hours", "Minutes", "Seconds"],
  couple: "Groom · Bride",
  groomLabel: "Groom",
  brideLabel: "Bride",
  gallery: "Our journey",
  photo: "Photo",
  allPhotos: "View all photos",
  close: "Close",
  programme: "Wedding programme",
  dayLabel: "Day",
  details: "Event details",
  time: "Time",
  venue: "Venue",
  map: "Map",
  calendar: "Calendar",
  gift: "Wedding gift",
  qr: "QR code for gifts",
  qrHint: "Tap to enlarge and scan",
  dress: "Dress code",
  men: "Men",
  women: "Women",
  dressNote: "Please wear formal dress",
  rsvp: "Will you join us?",
  name: "Your name",
  attending: "Will you attend?",
  yes: "Yes",
  no: "No",
  guests: "Number of guests",
  message: "Message",
  send: "Send",
  sending: "Sending…",
  success: "Thank you, your reply has been sent.",
  error: "Could not send your reply. Please try again.",
  contactLabel: "Contact",
  loading: "Loading…",
  notFound: "Invitation not found.",
  loadError: "Could not load. Please try again.",
  retry: "Try again",
  thanks: "Thank you",
  play: "Play music",
  pause: "Pause music",
};

const km: typeof en = {
  switchTo: "English",
  open: "ចុចដើម្បីបើក",
  heroTitle: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
  groomParents: "មាតាបិតាខាងកូនប្រុស",
  brideParents: "មាតាបិតាខាងកូនស្រី",
  together: "មានកិត្តិយសសូមគោរពអញ្ជើញ",
  request: "ចូលរួមជាភ្ញៀវកិត្តិយស ដើម្បីប្រសិទ្ធពរជ័យ សិរីសួស្តី",
  forYou: "សម្រាប់លោកអ្នក",
  invited: "សូមគោរពអញ្ជើញ",
  countdown: "រាប់ថយក្រោយ",
  units: ["ថ្ងៃ", "ម៉ោង", "នាទី", "វិនាទី"],
  couple: "កូនកំលោះ · កូនក្រមុំ",
  groomLabel: "កូនកំលោះ",
  brideLabel: "កូនក្រមុំ",
  gallery: "ដំណើររឿងរបស់យើង",
  photo: "រូបថត",
  allPhotos: "មើលរូបភាពទាំងអស់",
  close: "បិទ",
  programme: "កម្មវិធីអាពាហ៍ពិពាហ៍",
  dayLabel: "ថ្ងៃទី",
  details: "ព័ត៌មានពិធី",
  time: "ម៉ោង",
  venue: "ទីកន្លែង",
  map: "ផែនទី",
  calendar: "ប្រតិទិន",
  gift: "ចំណងដៃ",
  qr: "កូដ QR សម្រាប់អំណោយ",
  qrHint: "ចុចដើម្បីពង្រីក និងស្កេន",
  dress: "សម្លៀកបំពាក់",
  men: "ខាងប្រុស",
  women: "ខាងស្រី",
  dressNote: "សូមស្លៀកពាក់បែបផ្លូវការ",
  rsvp: "ឆ្លើយតបការអញ្ជើញ",
  name: "ឈ្មោះរបស់អ្នក",
  attending: "តើអ្នកនឹងចូលរួមទេ?",
  yes: "ចូលរួម",
  no: "មិនអាចចូលរួម",
  guests: "ចំនួនភ្ញៀវ",
  message: "សារជូនពរ",
  send: "ផ្ញើ",
  sending: "កំពុងផ្ញើ…",
  success: "សូមអរគុណ ការឆ្លើយតបរបស់អ្នកត្រូវបានផ្ញើហើយ។",
  error: "មិនអាចផ្ញើបានទេ សូមព្យាយាមម្តងទៀត។",
  contactLabel: "ទំនាក់ទំនង",
  loading: "កំពុងផ្ទុក…",
  notFound: "រកមិនឃើញការអញ្ជើញទេ។",
  loadError: "មិនអាចផ្ទុកបានទេ សូមព្យាយាមម្តងទៀត។",
  retry: "ព្យាយាមម្តងទៀត",
  thanks: "សូមអរគុណ",
  play: "បើកតន្ត្រី",
  pause: "បិទតន្ត្រី",
};

/** Extra lines of the formal Khmer invitation. English has no equivalent. */
export const formalKm = {
  titles: "ឯកឧត្តម លោកជំទាវ លោក លោកស្រី អ្នកនាង កញ្ញា",
  occasion: "ក្នុងសិរីមង្គលអាពាហ៍ពិពាហ៍",
  children: "កូនប្រុស កូនស្រី របស់យើងខ្ញុំ",
};

export const text = { km, en };
