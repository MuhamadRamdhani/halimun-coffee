// WIB is UTC+7 with no DST, so plain UTC arithmetic is enough
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
export const ROAST_EPOCH = "2026-01-12";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number) => String(n).padStart(2, "0");

// Parse YYYY-MM-DD into UTC midnight ms, rejecting malformed or impossible dates
function parseDate(date: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (m) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const ms = Date.UTC(y, mo - 1, d);
    const back = new Date(ms);
    if (back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d) {
      return ms;
    }
  }
  throw new Error(`Invalid date "${date}", expected YYYY-MM-DD`);
}

function toDateString(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

// Shift an instant so its UTC fields read as WIB wall-clock time
const wibShift = (now: Date) => new Date(now.getTime() + WIB_OFFSET_MS);

export function wibDate(now: Date): string {
  return toDateString(wibShift(now).getTime());
}

export function isMondayWib(now: Date): boolean {
  return wibShift(now).getUTCDay() === 1;
}

export function addDays(date: string, days: number): string {
  return toDateString(parseDate(date) + days * DAY_MS);
}

export function currentRoastDate(now: Date): string {
  const today = wibDate(now);
  const dow = wibShift(now).getUTCDay();
  return addDays(today, (8 - dow) % 7);
}

export function roastDayNumber(date: string): number {
  const weeks = Math.round((parseDate(date) - parseDate(ROAST_EPOCH)) / (7 * DAY_MS));
  return weeks + 1;
}

export function formatShortDate(date: string): string {
  const d = new Date(parseDate(date));
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function formatLongDate(date: string): string {
  const d = new Date(parseDate(date));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function formatWibDateTime(at: Date): string {
  const d = wibShift(at);
  const day = `${WEEKDAYS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
  return `${day}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
