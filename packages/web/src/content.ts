import type { Lang } from "./store";

// Names, date, venue, map and contact come from the wedding record.
// The programme and other wording below are still shared placeholders.

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "km" ? "km-KH" : "en-GB", {
    dateStyle: "full",
    timeZone: "Asia/Phnom_Penh",
  }).format(new Date(iso));
}

export function num(value: number, lang: Lang) {
  const s = String(value).padStart(2, "0");
  return lang === "en" ? s : s.replace(/\d/g, (d) => "០១២៣៤៥៦៧៨៩"[Number(d)]);
}

const en = {
  switchTo: "ខ្មែរ",
  open: "Tap to open",
  heroTitle: "Our Wedding",
  cover: "Cover picture",
  welcome:
    "Together with our families, we request the honour of your presence at our wedding.",
  forYou: "For you",
  invited: "You are invited",
  countdown: "Countdown",
  units: ["Days", "Hours", "Minutes", "Seconds"],
  couple: "Groom and Bride",
  groomLabel: "Groom",
  brideLabel: "Bride",
  gallery: "Our journey",
  photo: "Photo",
  programme: "Wedding programme",
  schedule: [
    ["7:00 AM", "Groom's procession"],
    ["9:00 AM", "Ring ceremony"],
    ["10:00 AM", "Hair cutting ceremony"],
    ["11:00 AM", "Knot tying ceremony"],
    ["5:00 PM", "Reception dinner"],
  ],
  details: "Event details",
  ceremony: "Ceremony: 7:00 AM, family home",
  reception: "Reception: 5:00 PM, reception hall",
  map: "View map",
  gift: "Wedding gift",
  qr: "QR code goes here",
  dress: "Dress code",
  men: "Men",
  women: "Women",
  dressNote: "Please wear formal or traditional dress.",
  rsvp: "RSVP",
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
  thanks: "Thank you",
  play: "Play music",
  pause: "Pause music",
};

const km: typeof en = {
  switchTo: "English",
  open: "ចុចដើម្បីបើក",
  heroTitle: "សិរីមង្គលអាពាហ៍ពិពាហ៍",
  cover: "រូបភាពគម្រប",
  welcome: "យើងខ្ញុំ និងក្រុមគ្រួសារ សូមគោរពអញ្ជើញចូលរួមជាអធិបតីក្នុងពិធីមង្គលការរបស់យើងខ្ញុំ។",
  forYou: "សម្រាប់លោកអ្នក",
  invited: "សូមគោរពអញ្ជើញ",
  countdown: "រាប់ថយក្រោយ",
  units: ["ថ្ងៃ", "ម៉ោង", "នាទី", "វិនាទី"],
  couple: "កូនកំលោះ និងកូនក្រមុំ",
  groomLabel: "កូនកំលោះ",
  brideLabel: "កូនក្រមុំ",
  gallery: "ដំណើររឿងរបស់យើង",
  photo: "រូបថត",
  programme: "កម្មវិធីអាពាហ៍ពិពាហ៍",
  schedule: [
    ["៧:០០ ព្រឹក", "ហែជំនូន"],
    ["៩:០០ ព្រឹក", "បំពាក់ចិញ្ចៀន"],
    ["១០:០០ ព្រឹក", "ពិធីកាត់សក់"],
    ["១១:០០ ព្រឹក", "ពិធីចងដៃ"],
    ["៥:០០ ល្ងាច", "ពិសាភោជនាហារ"],
  ],
  details: "ព័ត៌មានពិធី",
  ceremony: "ពិធីមង្គលការ៖ ម៉ោង ៧:០០ ព្រឹក នៅគេហដ្ឋាន",
  reception: "ពិធីជប់លៀង៖ ម៉ោង ៥:០០ ល្ងាច នៅសាលពិធី",
  map: "មើលផែនទី",
  gift: "ចំណងដៃ",
  qr: "ដាក់ QR កូដនៅទីនេះ",
  dress: "សម្លៀកបំពាក់",
  men: "បុរស",
  women: "ស្ត្រី",
  dressNote: "សូមស្លៀកពាក់បែបផ្លូវការ ឬបែបប្រពៃណី។",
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
  thanks: "សូមអរគុណ",
  play: "បើកតន្ត្រី",
  pause: "បិទតន្ត្រី",
};

export const text = { km, en };
