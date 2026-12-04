// Dates are simple "YYYY-MM-DD" strings in the phone's own time zone.

export function toKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): string {
  return toKey(new Date());
}

function parse(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const t = new Date(parse(key) + n * 86400000);
  return t.toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(key: string): number {
  return new Date(parse(key)).getUTCDay();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parse(b) - parse(a)) / 86400000);
}

/** Monday of the week (weeks start on Monday). */
export function mondayOf(key: string): string {
  const wd = weekday(key);
  return addDays(key, wd === 0 ? -6 : 1 - wd);
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function niceDate(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${DAY_NAMES[weekday(key)]}, ${MONTHS[m - 1]} ${d}`;
}

export function shortDate(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}`;
}

export function monthName(m: number) {
  return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m];
}

/** Date + time parts in New York time (used by the server for reminders). */
export const DEFAULT_TIME_ZONE = "America/New_York";
export const DEFAULT_REMINDER_TIME = "17:10";

/** Is this a time zone name the phone/server knows, like "America/Chicago"? */
export function isTimeZone(tz: string | null | undefined): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The time zone this phone is set to. */
export function deviceTimeZone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return isTimeZone(tz) ? tz : DEFAULT_TIME_ZONE;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** Date and clock time right now in a time zone. */
export function zonedNow(timeZone: string = DEFAULT_TIME_ZONE, now = new Date()) {
  const tz = isTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  const hour = Number(get("hour")) % 24;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour, minute: Number(get("minute")) };
}

export function newYorkNow(now = new Date()) {
  return zonedNow(DEFAULT_TIME_ZONE, now);
}

/** "17:10" -> 1030 (minutes after midnight). Bad input -> 5:10 pm. */
export function clockMinutes(hhmm: string | null | undefined): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? "");
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return clockMinutes(DEFAULT_REMINDER_TIME);
  return Number(m[1]) * 60 + Number(m[2]);
}

/** "17:10" -> "5:10 pm" */
export function niceClock(hhmm: string | null | undefined): string {
  const t = clockMinutes(hhmm);
  const h = Math.floor(t / 60), m = t % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** "America/New_York" -> "New York" */
export function niceTimeZone(tz: string | null | undefined): string {
  const z = isTimeZone(tz) ? tz : DEFAULT_TIME_ZONE;
  return z.split("/").pop()!.replace(/_/g, " ");
}

/** Should a reminder go out now? True from the chosen time until 30 minutes after. */
export function reminderDue(now: { hour: number; minute: number }, hhmm: string | null | undefined): boolean {
  const n = now.hour * 60 + now.minute;
  const t = clockMinutes(hhmm);
  return n >= t && n < t + 30;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "never";
  const d = new Date(iso);
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const day = toKey(d) === todayKey() ? "today" : shortDate(toKey(d));
  if (s < 60) return `just now (${time})`;
  return `${day} at ${time}`;
}
