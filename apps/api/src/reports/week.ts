/** Schools are in Brazil: the report week follows São Paulo time, not UTC. */
export const SCHOOL_TIME_ZONE = 'America/Sao_Paulo';

const DAY_MS = 86_400_000;

/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function localDate(instant: Date, timeZone: string = SCHOOL_TIME_ZONE): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    instant,
  );
}

/** Minutes the zone is ahead of UTC at an instant (São Paulo: -180). */
function offsetMinutes(instant: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((p) => p.type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name ?? '');
  if (!match) return 0; // "GMT" alone: UTC
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === '-' ? -minutes : minutes;
}

/** Adds days to a calendar date (YYYY-MM-DD). */
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from one calendar date to another. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** The instant a calendar date starts in a time zone. */
export function startOfLocalDay(date: string, timeZone: string = SCHOOL_TIME_ZONE): Date {
  const midnightUtc = Date.parse(`${date}T00:00:00Z`);
  // the offset at noon of that day: safe from a daylight-saving change at midnight
  const offset = offsetMinutes(new Date(midnightUtc + DAY_MS / 2), timeZone);
  return new Date(midnightUtc - offset * 60_000);
}

/** A week from Monday to Sunday in a time zone. */
export interface Week {
  /** Monday 00:00 local time, as an instant. */
  start: Date;
  /** The next Monday 00:00 local time (exclusive). */
  end: Date;
  /** The 7 calendar dates, Monday first. */
  days: string[];
}

/**
 * Which days of a week (Monday first) had at least one of these moments: the days a student
 * finished a round. Several on the same day count once; moments outside the week are left out.
 */
export function playedWeekDays(week: Week, moments: readonly Date[], timeZone: string = SCHOOL_TIME_ZONE): boolean[] {
  const played = new Set(moments.map((at) => localDate(at, timeZone)));
  return week.days.map((day) => played.has(day));
}

/** The Monday-to-Sunday week, in the schools' time zone, that contains an instant. */
export function weekOf(instant: Date, timeZone: string = SCHOOL_TIME_ZONE): Week {
  const today = localDate(instant, timeZone);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const monday = addDays(today, -((weekday + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  return { start: startOfLocalDay(monday, timeZone), end: startOfLocalDay(addDays(monday, 7), timeZone), days };
}
