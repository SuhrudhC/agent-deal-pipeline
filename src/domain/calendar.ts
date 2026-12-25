/** A calendar date, "YYYY-MM-DD". Rules never see clock times, so time zones cannot leak in. */
export type Day = string;

const MS_PER_DAY = 86_400_000;
const TIME_ZONE = "America/Chicago";

const centralDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const toUtc = (day: Day) => Date.parse(`${day}T00:00:00Z`);
const fromUtc = (ms: number): Day => new Date(ms).toISOString().slice(0, 10);

export function isDay(value: string): value is Day {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toUtc(value);
  return !Number.isNaN(ms) && fromUtc(ms) === value;
}

/** The date in US Central at a given instant. */
export function centralDay(instant: Date): Day {
  return centralDate.format(instant);
}

export function addDays(day: Day, count: number): Day {
  return fromUtc(toUtc(day) + count * MS_PER_DAY);
}

/** Calendar days from one date to another. Negative when `to` is earlier. */
export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtc(to) - toUtc(from)) / MS_PER_DAY);
}

export function isSunday(day: Day): boolean {
  return new Date(toUtc(day)).getUTCDay() === 0;
}

/** Monday to Saturday days after `from`, up to and including `to`. */
export function workingDaysBetween(from: Day, to: Day): number {
  const total = daysBetween(from, to);
  if (total <= 0) return 0;
  const weekday = new Date(toUtc(from)).getUTCDay();
  const sundays = Math.floor((weekday + total) / 7);
  return total - sundays;
}

/** The date after `count` Monday to Saturday days. */
export function addWorkingDays(from: Day, count: number): Day {
  let day = from;
  for (let left = count; left > 0; left--) {
    day = addDays(day, 1);
    if (isSunday(day)) day = addDays(day, 1);
  }
  return day;
}
