/*
 * Les horaires de commande et la pause (ARCHITECTURE.md §6.12). Pur : il se teste.
 *
 * Abidjan vit à l'heure universelle toute l'année, sans heure d'été : l'heure
 * du serveur, en UTC, est donc l'heure du restaurant.
 */

/** Un créneau d'une journée : « 11:00 » à « 23:00 ». Une fermeture plus tôt que l'ouverture passe minuit (un bar, jusqu'à 2 h). */
export interface DaySlot {
  open: string;
  close: string;
}

/** Les sept jours, du lundi au dimanche. `null` : fermé ce jour-là. */
export interface WeekSchedule {
  days: (DaySlot | null)[];
}

export const DAY_NAMES = {
  fr: ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"],
  en: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
} as const;
const SHORT = {
  fr: ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
} as const;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isTime = (value: string) => TIME.test(value);
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Le jour (0 = lundi) et la minute du jour, à cet instant. */
function clock(now: number): { day: number; minute: number; midnight: number } {
  const midnight = Math.floor(now / DAY) * DAY;
  // Le 1er janvier 1970 était un jeudi : le jour 0 de l'époque est le 3 d'une semaine qui commence le lundi.
  const day = (Math.floor(now / DAY) + 3) % 7;
  return { day, minute: Math.floor((now - midnight) / MINUTE), midnight };
}

/** Les plages ouvertes autour de cet instant, en millisecondes : celles de la veille, du jour et des sept jours suivants. */
function ranges(schedule: WeekSchedule, now: number): [number, number][] {
  const { day, midnight } = clock(now);
  const found: [number, number][] = [];
  for (let offset = -1; offset <= 7; offset += 1) {
    const slot = schedule.days[(day + offset + 7) % 7];
    if (!slot) continue;
    const start = midnight + offset * DAY + minutesOf(slot.open) * MINUTE;
    const length = (minutesOf(slot.close) - minutesOf(slot.open) + 24 * 60) % (24 * 60) || 24 * 60;
    found.push([start, start + length * MINUTE]);
  }
  return found;
}

/** Ouvert à cet instant ? Sans horaires, toujours. */
export function isOpenAt(schedule: WeekSchedule | null | undefined, now: number): boolean {
  if (!schedule) return true;
  return ranges(schedule, now).some(([start, end]) => start <= now && now < end);
}

/** La prochaine ouverture, dans les sept jours ; `null` si le restaurant n'ouvre jamais. */
export function nextOpening(schedule: WeekSchedule, now: number): number | null {
  const later = ranges(schedule, now)
    .filter(([start]) => start > now)
    .map(([start]) => start);
  return later.length > 0 ? Math.min(...later) : null;
}

export type Closed = { reason: "pause" | "hours"; until: number | null };

/** Les commandes sont-elles prises à cet instant ? `null` : oui. Sinon, pourquoi, et jusqu'à quand. */
export function closedNow(place: { schedule?: WeekSchedule | null; pausedUntil?: number | null }, now: number): Closed | null {
  if (place.pausedUntil && place.pausedUntil > now) {
    // Une pause « jusqu'à ce que je rouvre » n'a pas d'heure de fin à annoncer.
    return { reason: "pause", until: place.pausedUntil >= now + 30 * DAY ? null : place.pausedUntil };
  }
  if (!place.schedule || isOpenAt(place.schedule, now)) return null;
  return { reason: "hours", until: nextOpening(place.schedule, now) };
}

/** « 11 h », « 11 h 30 » ; en anglais « 11:30 ». */
export function hourText(time: string, lang: "fr" | "en" = "fr"): string {
  const [hours, minutes] = [Number(time.slice(0, 2)), time.slice(3, 5)];
  if (lang === "en") return `${hours}:${minutes}`;
  return minutes === "00" ? `${hours} h` : `${hours} h ${minutes}`;
}

const timeOf = (at: number) => new Date(at).toISOString().slice(11, 16);

/** Quand cela reprend, en mots : « à 18 h », « demain à 11 h », « lundi à 11 h ». */
export function whenText(at: number, now: number, lang: "fr" | "en" = "fr"): string {
  const days = Math.floor(at / DAY) - Math.floor(now / DAY);
  const hour = hourText(timeOf(at), lang);
  if (lang === "en") return days === 0 ? `at ${hour}` : days === 1 ? `tomorrow at ${hour}` : `${DAY_NAMES.en[clock(at).day]} at ${hour}`;
  return days === 0 ? `à ${hour}` : days === 1 ? `demain à ${hour}` : `${DAY_NAMES.fr[clock(at).day]} à ${hour}`;
}

/** Le bandeau de la page, quand les commandes ne sont pas prises. */
export function closedText(closed: Closed, now: number, lang: "fr" | "en" = "fr"): string {
  const when = closed.until === null ? null : whenText(closed.until, now, lang);
  if (lang === "en") {
    if (closed.reason === "pause") return when ? `Orders are paused. They resume ${when}.` : "Orders are paused for now.";
    return when ? `We're closed. Orders open ${when}.` : "We're closed.";
  }
  if (closed.reason === "pause") return when ? `Les commandes sont en pause. Elles reprennent ${when}.` : "Les commandes sont en pause pour le moment.";
  return when ? `Nous sommes fermés. Les commandes ouvrent ${when}.` : "Nous sommes fermés.";
}

const sameSlot = (a: DaySlot | null, b: DaySlot | null) => (a === null ? b === null : b !== null && a.open === b.open && a.close === b.close);

/** Les horaires en une ligne : « lun.–ven. : 11 h – 23 h · sam. : 12 h – 2 h · dim. : fermé ». */
export function describeSchedule(schedule: WeekSchedule, lang: "fr" | "en" = "fr"): string {
  const parts: string[] = [];
  for (let start = 0; start < 7; ) {
    let end = start;
    while (end + 1 < 7 && sameSlot(schedule.days[end + 1], schedule.days[start])) end += 1;
    const slot = schedule.days[start];
    const days = start === end ? SHORT[lang][start] : `${SHORT[lang][start]}–${SHORT[lang][end]}`;
    const hours = slot ? `${hourText(slot.open, lang)} – ${hourText(slot.close, lang)}` : lang === "en" ? "closed" : "fermé";
    parts.push(start === 0 && end === 6 ? (lang === "en" ? `Every day: ${hours}` : `Tous les jours : ${hours}`) : `${days} : ${hours}`);
    start = end + 1;
  }
  return parts.join(" · ");
}

/** Une semaine lue depuis la base, ou un formulaire : tout ce qui n'a pas la bonne forme est refusé. */
export function readSchedule(value: unknown): WeekSchedule | null {
  if (!value || typeof value !== "object" || !Array.isArray((value as WeekSchedule).days)) return null;
  const days = (value as WeekSchedule).days;
  if (days.length !== 7) return null;
  const clean = days.map((slot) => (slot && isTime(slot.open) && isTime(slot.close) ? { open: slot.open, close: slot.close } : null));
  return clean.some(Boolean) ? { days: clean } : null;
}
